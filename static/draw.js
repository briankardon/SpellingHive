
function get_hex_coords(x, y, r, start_angle=0) {
  let angle = start_angle;
  let angle_radians;
  let coords = {xs: [], ys: []};
  for (let k = 0; k < 6; k++) {
    angle_radians = angle * Math.PI / 180
    const xk = Math.cos(angle_radians)*r + x;
    const yk = Math.sin(angle_radians)*r + y;
    coords.xs.push(xk);
    coords.ys.push(yk);
    angle = angle + 60;
  }
  return coords
}

function draw_hex(ctx, x, y, r, letter, color, letter_color, start_angle) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const coords = get_hex_coords(x, y, r, start_angle);
  for (let k = 0; k <= 6; k++) {
    const xk = coords.xs[k % 6];
    const yk = coords.ys[k % 6];
    if (k == 0) {
      ctx.moveTo(xk, yk);
    } else {
      ctx.lineTo(xk, yk);
    }
  }
  ctx.fill();
  ctx.font = "bold " + Math.round(r) + "px Arial";
  ctx.fillStyle = letter_color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(letter, x, y+r/20);
}

function clear_canvas(canvas, ctx) {
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function draw_hive(ctx, x, y, r_cell, margin, letters, required_letter, color, letter_color, required_letter_color) {
  const coords = get_hex_coords(x, y, 2*r_cell + margin, 0);
  let regions = [];
  for (let k = 0; k < 6; k++) {
    const xk = coords.xs[k % 6];
    const yk = coords.ys[k % 6];
    draw_hex(ctx, xk, yk, r_cell, letters[k], color, letter_color, 30);
    regions.push({
      x:  xk,
      y:  yk,
      r:  r_cell,
      r2: r_cell*r_cell,
      L: letters[k]
    });
  }
  draw_hex(ctx, x, y, r_cell, required_letter, color, required_letter_color, 30);
  regions.push({
    x:  x,
    y:  y,
    r:  r_cell,
    r2: r_cell*r_cell,
    L: required_letter
  });
  return regions;
}
