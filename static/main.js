var messageFadeTime;
var socket;
var my_id;
var html_styles;

function get_id() {
  return get_cookie('USER_ID');
}

function get_cookie(name) {
  const name_marker = name + '=';
  const cookies = document.cookie.split(';');
  let value = null;
  for (let i = 0; i < cookies.length; i++) {
    let cookie = cookies[i].trim();
    if (cookie.indexOf(name_marker) === 0) {
      value = cookie.substring(name_marker.length, cookie.length);
      value = decodeURIComponent(value);
      break;
    }
  }
  return value;
}

function go_to_game() {
  window.location.href = '/game';
}

function go_to_lobby() {
  window.location.href = '/lobby';
}

function show_message(message) {
  const new_message = document.createElement("p");
  new_message.textContent = message;
  new_message.classList.add('message');
  UI.messages.append(new_message);
  setTimeout(
    function() {new_message.remove()},
    messageFadeTime
  )
}

document.addEventListener("DOMContentLoaded", function() {
  html_styles = window.getComputedStyle(document.documentElement);

  messageFadeTime = parseFloat(html_styles.getPropertyValue('--message-fade-time')) * 1000;
  my_id = get_id();

  console.log('Ready to connect to server. Cookie:', document.cookie);

  socket = io({
    path: '/web/SpellingHive/socket.io',
    transports: ['polling'],
  });

});
