var UI = {}
var game_state;

// my_id available from main.js

function update_game_state_display() {
  if (!game_state) {
    return;
  }
  if (game_state.started) {
    // Game already started
    console.log('game already started, redirecting to game');
    go_to_game();
    return;
  }
}

function update_player_list() {
  UI.player_list.replaceChildren();
  const player_ids = Object.keys(game_state.players).sort(player_id => game_state.players[player_id].team);
  for (let player_id of player_ids) {
    let player_name = game_state.players[player_id].name;
    if (player_id == my_id) {
      player_name = player_name + " (me)";
    }
    const player_line = document.createElement("p");

    const player_name_span = document.createElement("span");
    let team_id = game_state.players[player_id].team;
    let team_name = game_state.team_info[team_id].name;
    player_name_span.textContent = player_name + ' [Team ' + team_name + ']';

    player_line.append(player_name_span);

    if (player_id == my_id) {
      if (game_state.team_info[team_id].members.length > 1) {
        const leave_team_button = document.createElement("button");
        leave_team_button.classList.add('inline_button');
        leave_team_button.textContent = 'Leave team';
        leave_team_button.onclick = function (event) {
          socket.emit('set_team', { data: null, id: my_id })
        };
        player_line.append(leave_team_button);
      }
    } else {
      const team_up_button = document.createElement("button");
      team_up_button.classList.add('inline_button');
      team_up_button.textContent = 'Team up';
      team_up_button.onclick = function (event) {
        socket.emit('set_team', { data: team_id, id: my_id })
      };
      player_line.append(team_up_button);
    }

    player_list.append(player_line);
  }

}

document.addEventListener("DOMContentLoaded", function() {
  UI.start_game_button = document.getElementById('start_game_button');
  UI.player_list = document.getElementById('player_list');
  UI.player_name_input = document.getElementById('player_name_input');
  UI.chat_input = document.getElementById('chat_input');
  UI.messages = document.getElementById('messages');


  UI.start_game_button.onclick = function (event) {
    console.log('requesting new game');
    socket.emit("new_game_request", { data: "", id: my_id });
  };
  UI.chat_input.addEventListener('keydown', function(event) {
    // Check if the pressed key is "Enter"
    if (event.key === 'Enter') {
      socket.emit('chat', { data: UI.chat_input.value, id: my_id });
      UI.chat_input.value = '';
    }
  });
  UI.player_name_input.addEventListener('keydown', function(event) {
    // Check if the pressed key is "Enter"
    let new_name = UI.player_name_input.value;
    if (event.key === 'Enter' && new_name.length > 0) {
      socket.emit('rename', { data: new_name, id: my_id });
      UI.chat_input.value = '';
    }
  });

  socket.on('start_game', function(msg) {
    console.log('game is starting!');
    go_to_game();
  });
  socket.on('update_game_state', function(msg) {
    game_state = msg['data'];
    comment = msg['comment'];
    show_message(comment);
    update_player_list();
    update_game_state_display();
  });
  socket.on('message', function(msg) {
    console.log('displaying message:', msg.data)
    show_message(msg.data);
  });
  //
  // socket.on('connect', function(msg) {
  // });

});
