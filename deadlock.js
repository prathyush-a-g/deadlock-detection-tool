// ================= GLOBAL =================
let progress = 0;
let animationCycles = 0;
const maxCycles = 2;


// ================= GENERATE TABLES =================
function generateTables() {
  const p = +document.getElementById("numP").value;
  const r = +document.getElementById("numR").value;

  let allocHTML = "<h3>Allocation Matrix (R → P)</h3><table>";
  let reqHTML   = "<h3>Request Matrix (P → R)</h3><table>";

  for (let i = 0; i < p; i++) {
    allocHTML += "<tr>";
    reqHTML   += "<tr>";

    for (let j = 0; j < r; j++) {
      allocHTML += `<td><input id="alloc${i}${j}" type="number" min="0" value="0"></td>`;
      reqHTML   += `<td><input id="req${i}${j}" type="number" min="0" value="0"></td>`;
    }

    allocHTML += "</tr>";
    reqHTML   += "</tr>";
  }

  allocHTML += "</table>";
  reqHTML   += "</table>";

  document.getElementById("allocationTable").innerHTML = allocHTML;
  document.getElementById("requestTable").innerHTML   = reqHTML;
}


// ================= DEADLOCK CHECK =================
function checkDeadlock() {

  const p = +document.getElementById("numP").value;
  const r = +document.getElementById("numR").value;

  const alloc = [], req = [];

  for (let i = 0; i < p; i++) {
    alloc[i] = [];
    req[i] = [];
    for (let j = 0; j < r; j++) {
      alloc[i][j] = +document.getElementById(`alloc${i}${j}`).value || 0;
      req[i][j]   = +document.getElementById(`req${i}${j}`).value || 0;
    }
  }

  // reset animation
  progress = 0;
  animationCycles = 0;

  // -------- RELATIONS --------
  let relation = "";
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < r; j++) {
      if (alloc[i][j] > 0) relation += `R${j} → P${i}<br>`;
      if (req[i][j] > 0)   relation += `P${i} → R${j}<br>`;
    }
  }
  document.getElementById("relation").innerHTML = relation || "No relations";

  // -------- DEADLOCK (cycle on wait-for graph) --------
  const graph = Array.from({ length: p }, () => []);

  for (let i = 0; i < p; i++) {
    for (let j = 0; j < r; j++) {
      if (req[i][j] > 0) {
        for (let k = 0; k < p; k++) {
          if (alloc[k][j] > 0) graph[i].push(k);
        }
      }
    }
  }

  const visited = Array(p).fill(false);
  const stack   = Array(p).fill(false);

  function dfs(v) {
    visited[v] = stack[v] = true;
    for (const n of graph[v]) {
      if (!visited[n] && dfs(n)) return true;
      if (stack[n]) return true;
    }
    stack[v] = false;
    return false;
  }

  let deadlock = false;
  for (let i = 0; i < p; i++) {
    if (!visited[i] && dfs(i)) {
      deadlock = true;
      break;
    }
  }

  const result = document.getElementById("result");
  const solution = document.getElementById("solution");

  if (deadlock) {
    result.innerHTML = "❌ Deadlock Detected";
    result.className = "deadlock";
    solution.innerHTML = "Break the cycle (release resources or terminate a process).";
  } else {
    result.innerHTML = "✅ No Deadlock";
    result.className = "safe";
    solution.innerHTML = "System is in safe state.";
  }

  // -------- GRAPH --------
  if (p > 6 || r > 6) {
    showGraphMessage();
  } else {
    drawGraph(alloc, req);
  }
}


// ================= GRAPH MESSAGE =================
function showGraphMessage() {
  const canvas = document.getElementById("ragCanvas");
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ef4444";
  ctx.font = "16px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "Graph supports max 6 nodes for clarity",
    canvas.width / 2,
    canvas.height / 2
  );
}


// ================= DRAW GRAPH =================
function drawGraph(alloc, req) {

  const canvas = document.getElementById("ragCanvas");
  const ctx = canvas.getContext("2d");

  const p = alloc.length;
  const r = alloc[0].length;

  // positions (dynamic spacing)
  const pSpacing = canvas.height / (p + 1);
  const rSpacing = canvas.height / (r + 1);

  const P = [];
  const R = [];

  for (let i = 0; i < p; i++) {
    P.push({ x: 120, y: (i + 1) * pSpacing });
  }

  for (let j = 0; j < r; j++) {
    R.push({ x: canvas.width - 120, y: (j + 1) * rSpacing });
  }

  function isVisible() {
    const rect = canvas.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom >= 0;
  }

  function animate() {

    if (!isVisible()) {
      requestAnimationFrame(animate);
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    progress += 0.02;

    if (progress >= 1) {
      progress = 0;
      animationCycles++;
    }

    // STOP after cycles
    if (animationCycles >= maxCycles) {
      drawFinalGraph(ctx, P, R, alloc, req);
      return;
    }

    drawNodes(ctx, P, R);

    // animated edges
    for (let i = 0; i < p; i++) {
      for (let j = 0; j < r; j++) {

        if (req[i][j] > 0) {
          drawAnimatedArrow(ctx, P[i], R[j], "#3b82f6", progress);
        }

        if (alloc[i][j] > 0) {
          drawAnimatedArrow(ctx, R[j], P[i], "#22c55e", progress);
        }
      }
    }

    requestAnimationFrame(animate);
  }

  animate();
}


// ================= DRAW NODES =================
function drawNodes(ctx, P, R) {

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // processes
  P.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, 2 * Math.PI);
    ctx.fillStyle = "#3b82f6";
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.fillText("P" + i, p.x, p.y);
  });

  // resources
  R.forEach((r, j) => {
    ctx.fillStyle = "#fde047";
    ctx.fillRect(r.x - 20, r.y - 20, 40, 40);
    ctx.fillStyle = "black";
    ctx.fillText("R" + j, r.x, r.y);
  });
}


// ================= FINAL GRAPH =================
function drawFinalGraph(ctx, P, R, alloc, req) {

  drawNodes(ctx, P, R);

  for (let i = 0; i < P.length; i++) {
    for (let j = 0; j < R.length; j++) {

      if (req[i][j] > 0) {
        drawArrow(ctx, P[i], R[j], "#3b82f6");
      }

      if (alloc[i][j] > 0) {
        drawArrow(ctx, R[j], P[i], "#22c55e");
      }
    }
  }
}


// ================= ANIMATED ARROW =================
function drawAnimatedArrow(ctx, from, to, color, progress) {

  const x = from.x + (to.x - from.x) * progress;
  const y = from.y + (to.y - from.y) * progress;

  // line
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  // arrow head when near end
  if (progress > 0.95) {
    drawArrowHead(ctx, from, to, color);
  }
}


// ================= STATIC ARROW =================
function drawArrow(ctx, from, to, color) {

  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  drawArrowHead(ctx, from, to, color);
}


// ================= ARROW HEAD =================
function drawArrowHead(ctx, from, to, color) {

  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const size = 10;

  ctx.beginPath();
  ctx.moveTo(to.x, to.y);

  ctx.lineTo(
    to.x - size * Math.cos(angle - Math.PI / 6),
    to.y - size * Math.sin(angle - Math.PI / 6)
  );

  ctx.lineTo(
    to.x - size * Math.cos(angle + Math.PI / 6),
    to.y - size * Math.sin(angle + Math.PI / 6)
  );

  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}