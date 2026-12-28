from flask import Flask
from flask import redirect
from flask import url_for
from flask import render_template
from flask import make_response
from flask import request
import functools
from flask_socketio import SocketIO, emit, ConnectionRefusedError
from game import Game, PlayerError
import json
import re
import uuid
from bidict import bidict
from user import UserMap
from werkzeug.middleware.proxy_fix import ProxyFix

# Bidirectional mapping of user id to session id
userMap = UserMap()

app = Flask(__name__)

app.config['SECRET_KEY'] = 'secret!'

socketio = SocketIO(
    app
    # ping_timeout=10,
    # ping_interval=10,
)

# Set up reverse proxy so the app can live under an arbitrary web root
app.wsgi_app = ProxyFix(app.wsgi_app, x_prefix=1)

game = Game()

USER_ID_KEY = 'USER_ID'

print('************* SERVER STARTING')

# Decorator for @app.route functions to ensure user has a registered user id and that the current sid is recorded
# Decorate this after the @app.route decorator


# Decorator to ensure sid is current
def update_sid(func):
    @functools.wraps(func)
    def wrapper(message, *args, **kwargs):
        print('********* UPDATING SID')
        if message is not None:
            if 'id' in message:
                # There was a message with an ID
                id = message['id']
                print('Got an ID:', id)
                # message came with an id field - update sid
                userMap.update_sid(uid=message['id'], new_sid=request.sid)
                print('Updated sid to', request.sid)
                return func(message, *args, **kwargs)
            else:
                # There was a message, just no ID
                print('No ID in message')
                return func(message, *args, **kwargs)
        else:
            # No message at all
            print('No ID in message')
            return func(*args, **kwargs)
    return wrapper

def ensure_id(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        id = request.cookies.get(USER_ID_KEY)
        print('************* ENSURING ID')
        print('ID is', id)

        response = func(*args, **kwargs)
        response = make_response(response)

        if id is None:
            # User has not connected yet
            print('user has never registered')
            id = uuid.uuid4().hex
        elif userMap.is_user(uid=id):
            print('user already registered this run:', id)
        else:
            print('user is not registered yet this run:', id)

        if not userMap.is_user(uid=id):
            userMap.add_user(uid=id)
        response.set_cookie(USER_ID_KEY, id)
        print('User registered', id)
        return response
    return wrapper

@app.route('/')
@ensure_id
def home_page(**kwargs):
    print('************* HOME PAGE LOAD')
    return redirect(url_for('lobby_page', **kwargs))

@app.route('/lobby')
@ensure_id
def lobby_page(**kwargs):
    print('************* LOBBY PAGE LOAD')
    return render_template('lobby.html')

@app.route('/game')
@ensure_id
def game_page(**kwargs):
    print('************* GAME PAGE LOAD')
    return render_template('game.html')

@socketio.on('new_game_request')
@update_sid
def new_game(message):
    print('got new game request')
    global game
    if not game.started:
        print('New game requested')
        game.reset()
        game.start()
        update_client_game_state()
        emit('start_game', {'data': None}, broadcast=True)
    else:
        print('New game requested but game was already started')

@socketio.on('update_request')
@update_sid
def new_game(message):
    print('got update request')
    update_client_game_state()

@socketio.on('end_game_request')
@update_sid
def end_game_request(message):
    print('got end game request')
    id = message['id']
    name = game.players[id]['name']
    text_message = name + ' wants to end the game';
    print('sending chat:', text_message)
    broadcast_message(text_message)
    game.mark_player_done(id)
    if game.finished:
        game_over()

# def send_letters():
#     emit('letters', {'data': game.letters})

def get_player_list():
    players = {id:game.players[id]['name'] for id in game.players}
    emit('player_list', {'data':players })

def get_client_game_state():
    return dict(
        players=game.players,
        team_info=game.get_team_info(),
        played_words=game.played_words,
        started = game.started,
        finished=game.finished,
        letters=game.letters,
        required_letter=game.required_letter,
        words=game.words,
    )

def increment_name(name):
    match = re.search('(.*)(_([0-9]+))', name)
    if match:
        base_name = match.groups(1)
        if len(match.groups()) > 2:
            number = int(match.groups(3))
        else:
            number = 0
    else:
        base_name = name
        number = 0

    number = number + 1

    new_name = "{bn}_{k}".format(bn=base_name, k=number)
    return new_name

def update_client_game_state(message='', broadcast=True):
    emit('update_game_state', {'data': get_client_game_state(), 'comment':message}, broadcast=broadcast)

def broadcast_message(text_message):
    # Send message to all players
    emit('message', {'data': text_message}, broadcast=True)

@socketio.on('chat')
@update_sid
def chat(message):
    id = message['id']
    name = game.players[id]['name']
    text_message = name + ' says: ' + message['data']
    print('sending chat:', text_message)
    broadcast_message(text_message)

@socketio.on('connect')
@update_sid
def connect(message=None):
    id = request.cookies.get(USER_ID_KEY)
    sid = request.sid
    print('Got connect signal from id:', id)
    if not userMap.is_user(uid=id):
        userMap.add_user(uid=id, sid=sid)
    player_info = game.is_player(id)
    if player_info:
        print('RX/TX: Player reconnected')
        # emit('player_added', {'data': 'Player {id} reconnected'.format(id=id)})
    else:
        game.add_player(id, 'Mystery player')
        print('RX/TX: Player connected')
        # emit('player_added', {'data': 'Player {id} connected'.format(id=id)})
    update_client_game_state();

@socketio.on('rename')
@update_sid
def rename(message):
    id = message['id']
    old_name = game.get_player_name(id)
    new_name = message['data']
    message = old_name + " changed name to " + new_name
    game.rename_player(id, new_name)
    # emit('rename', {'data': 'renamed {id} from {o} to {n}'.format(id=id, o=old_name, n=new_name)})
    update_client_game_state(message=message)

@socketio.on('set_team')
@update_sid
def set_team(message):
    id = message['id']
    team_id = message['data']
    if team_id is None:
        # Left team
        old_team_name = game.get_player_team_name(id)
        player_name = game.get_player_name(id)
        game.clear_player_team(id)
        notification = '{p} left team {ot}'.format(p=player_name, ot=old_team_name)
    else:
        # Switched team
        old_team_name = game.get_player_team_name(id)
        player_name = game.get_player_name(id)
        game.set_player_team(id, team_id)
        new_team_name = game.get_player_team_name(id)
        notification = '{p} left team {ot} and joined team {nt}'.format(p=player_name, ot=old_team_name, nt=new_team_name)
    update_client_game_state(message=notification)

@socketio.on('play_word')
@update_sid
def play_word(message):
    id = message['id']
    word = message['data']
    score, msg = game.play_word(id, word)
    if game.finished:
        game_over()
    message = "{p} point{s}: {msg}".format(p=score, s='s'*(score!=1), msg=msg)
    update_client_game_state(message=message)

def game_over():
    winner_ids = game.get_winner()
    winner_names = [game.get_player_name(id) for id in winner_ids]
    if len(winner_names) == 1:
        message = 'Game over: ' + winner_names[0] + ' wins!'
    else:
        message = 'Game over: Tie between ' + ' and '.join(winner_names)
    update_client_game_state(message=message)
    send_players_to_lobby()

def send_players_to_lobby():
    emit('go_to_lobby', { 'data': '', 'delay': 5000 }, broadcast=True)

@socketio.on('disconnect')
@update_sid
def disconnect(reason):
    print('disconnect sid=', request.sid)
    print('RX/TX: Client disconnected because:', reason)
    if userMap.is_user(sid=request.sid):
        id = userMap.get_uid(request.sid)
        name = game.get_player_name(id)
        message = name + ' left'
        game.remove_player(id)
        userMap.remove_user(uid=id)
        print('Removed user uid=', id)
        update_client_game_state(message=message)
    else:
        print('Someone left, dunno who')


if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=8123, allow_unsafe_werkzeug=True)
