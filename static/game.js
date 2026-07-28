var UI = {}
var game_state;
var letter_order = [0, 1, 2, 3, 4, 5, 6];

function shuffle_letters() {
  shuffle(letter_order);
}

function shuffle(array) {
  let currentIndex = array.length;

  // While there remain elements to shuffle...
  while (currentIndex != 0) {

    // Pick a remaining element...
    let randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;

    // And swap it with the current element.
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }
}

function update_game_state_display() {
  if (!game_state) {
    return;
  }
  update_letter_display();
  update_word_lists();
}

function update_word_lists() {
  if (!game_state) {
    return;
  }
  UI.word_lists_container.replaceChildren();
  const player_ids = Object.keys(game_state.players);
  for (let player_id of player_ids) {
    let player_name = game_state.players[player_id].name;
    if (player_id == my_id) {
      player_name = "Me";
    }
    const word_list_wrapper = document.createElement("div");
    word_list_wrapper.classList.add('word-list-wrapper');

    const word_list_header = document.createElement("div");
    word_list_header.classList.add('word-list-header');
    const score = game_state.players[player_id].score;
    word_list_header.textContent = "Player: " + player_name + ' (' + score + ' points)'; // + ' (' + player_id + ')';

    const word_list = document.createElement("div");
    word_list.classList.add('word-list');
    for (const word of game_state.players[player_id].played_words) {
      const word_line = document.createElement("span");
      word_line.classList.add('word');
      word_line.textContent = word.toUpperCase();
      word_list.append(word_line);
    }
    word_list_wrapper.append(word_list_header);
    word_list_wrapper.append(word_list);
    UI.word_lists_container.append(word_list_wrapper);
  }
}
function update_letter_display() {
  if (!game_state) {
    return;
  }
  let display_letters = letter_order.map(index => game_state.letters[index]);
  let optional_letters = display_letters.filter(letter => letter != game_state.required_letter).map(letter => letter.toUpperCase());
  let required_letter = game_state.required_letter.toUpperCase();

  let x = UI.canvas.width/2;
  let y = UI.canvas.height/2;
  let r_cell = 30;
  let margin = 2;
  let color = 'yellow';
  let letter_color = 'black';
  let required_letter_color = 'orangered';

  clear_canvas(UI.canvas, UI.ctx);
  UI.hover_regions = draw_hive(UI.ctx, x, y, r_cell, margin, optional_letters, required_letter, color, letter_color, required_letter_color);

  // let display_letters = [...game_state.letters];
  // // Use personal display order
  // let required_index = display_letters.indexOf(game_state.required_letter);
  // display_letters.splice(required_index, 1, '*' + game_state.required_letter + '*')
  // UI.letters.textContent = display_letters.join(' ').toUpperCase()
}

function submitWords() {
  let words = UI.play_word_input.value.split('\n').map(word => word.trim()).filter(word => word.length > 0);
  for (word of words) {
    socket.emit('play_word', { data: word, id: my_id });
  }
  UI.play_word_input.value = '';
}

document.addEventListener("DOMContentLoaded", function() {
  UI.canvas = document.getElementById("main_canvas");
  UI.canvas.width = 400;
  UI.canvas.height = 200;
  UI.ctx = UI.canvas.getContext('2d');
  UI.letters = document.getElementById('letters');
  UI.word_lists_container = document.getElementById('word-lists-container');
  UI.log = document.getElementById('log');
  UI.play_word_input = document.getElementById('play_word_input');
  UI.end_game_button = document.getElementById('end_game_button');
  UI.chat_input = document.getElementById('chat_input');
  UI.messages = document.getElementById('messages');
  UI.shuffle_button = document.getElementById('shuffle_button')
  UI.submit_word_button = document.getElementById('submit_word_button');
  UI.hover_regions;

  UI.end_game_button.onclick = function (event) {
    socket.emit('end_game_request', { data: '', id: my_id });
  };
  UI.shuffle_button.onclick = function (event) {
    shuffle_letters();
    update_letter_display();
  };

  UI.play_word_input.addEventListener('keydown', function(event) {
    // Check if the pressed key is "Enter"
    if (event.key === 'Enter' && (event.getModifierState("Control") + event.getModifierState("Alt") + event.getModifierState("Meta")) > 0) {
      event.preventDefault();
      submitWords();
    }
  });
  UI.submit_word_button.onclick = function(event) {
    submitWords();
  }
  UI.chat_input.addEventListener('keydown', function(event) {
    // Check if the pressed key is "Enter"
    if (event.key === 'Enter') {
      socket.emit('chat', { data: UI.chat_input.value, id: my_id });
      UI.chat_input.value = '';
    }
  });
  UI.canvas.addEventListener('mousedown', event => {
    let x = event.offsetX;
    let y = event.offsetY;
    let inside = UI.hover_regions.map(region => ((region.x - x)**2 + (region.y - y)**2) < region.r2);
    for (let k = 0; k < inside.length; k++) {
      if (inside[k]) {
        UI.play_word_input.value = UI.play_word_input.value + UI.hover_regions[k].L;
        return;
      }
    }

  });

  socket.on('letters', function(msg) {
    game_state.letters = msg.data;
    update_letter_display();
  });
  socket.on('update_game_state', function(msg) {
    game_state = msg['data'];
    if (!game_state.started) {
      // Game hasn't started yet
      console.log('game has not started, redirecting to lobby');
      go_to_lobby();
      return;
    }
    comment = msg['comment'];
    show_message(comment);
    update_game_state_display()
  });
  socket.on('your_id', function(msg) {
    my_id = msg.data;
  });
  socket.on('go_to_lobby', function (msg) {
    if (msg.delay == 0) {
      go_to_lobby();
    } else {
      setTimeout(go_to_lobby, msg.delay);
    }

  });

  socket.on('message', function(msg) {
    show_message(msg.data);
  });

  // Request a new game from server
  socket.emit('update_request', { data: "", id: my_id });
  // socket.emit('new_game_request', { data: "", id: my_id });

});
