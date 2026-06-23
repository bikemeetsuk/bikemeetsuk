console.log("APP JS LOADED");

// =====================
// STATE
// =====================
let currentTab = "home";
let meets = JSON.parse(localStorage.getItem("meets") || "[]");
let editingId = null;

// =====================
// MAP STATE
// =====================
let mapInstance = null;
let markers = [];

// =====================
// USER
// =====================
window.currentUser = localStorage.getItem("username");

if (!window.currentUser) {
  window.currentUser = prompt("Enter your rider name:");
  if (!window.currentUser) window.currentUser = "Guest Rider";
  localStorage.setItem("username", window.currentUser);
}
// =====================
// ADMIN CHECK
// =====================

window.isAdmin = false;

if (
    window.currentUser &&
    window.currentUser.toLowerCase() === "admin"
) {
    window.isAdmin = true;
}

// =====================
// SAFE DATA
// =====================
meets = meets.map(m => ({
  ...m,
  attendees: m.attendees || []
}));

// =====================
// SAVE
// =====================
function save() {
  localStorage.setItem("meets", JSON.stringify(meets));
}

// =====================
// TAB SYSTEM
// =====================
function switchTab(tab) {
  currentTab = tab;

  const home = document.getElementById("homeView");
  const map = document.getElementById("mapView");
  const add = document.getElementById("addView");

  if (home) home.style.display = "none";
  if (map) map.style.display = "none";
  if (add) add.style.display = "none";

  document.querySelectorAll(".bottom-nav button")
    .forEach(b => b.classList.remove("active"));

  const activeBtn = document.getElementById("tab-" + tab);
  if (activeBtn) activeBtn.classList.add("active");

  // HOME
  if (tab === "home") {
    if (home) home.style.display = "block";
    render();
  }

  // ADD
  if (tab === "add") {
    if (add) add.style.display = "block";
  }

  // MAP
  if (tab === "map") {
    if (map) map.style.display = "block";

  setTimeout(() => {
    initMap();
    updateMapPins();

    if (mapInstance) {
        mapInstance.invalidateSize();
    }
}, 300);
  }
}

// =====================
// ADD / EDIT MEET
// =====================
function addMeet() {
  const name = document.getElementById("name").value.trim();
  const date = document.getElementById("date").value;
  const location = document.getElementById("location").value.trim();
  const description = document.getElementById("description").value.trim();
  const meetType = document.getElementById("meetType").value;
  const meetImage = document.getElementById("meetImage").value.trim();

  if (!name || !date || !location) {
    alert("Please fill in all fields");
    return;
  }

const meet = {
    id: editingId !== null ? editingId : Date.now(),
    name,
    date,
    location,
    description,
    meetType,
    organiser: window.currentUser,

    status: "pending",

    attendees: [{
        name: window.currentUser,
        joined: new Date().toISOString()
    }]
};

  if (editingId !== null) {
    meets = meets.map(m =>
      m.id === editingId ? { ...meet, attendees: m.attendees } : m
    );
    editingId = null;
  } else {
    meets.push(meet);
  }

  save();
  clearForm();
  render();

  switchTab("home");
  document.getElementById("description").value = "";
}

// =====================
// DELETE
// =====================
function deleteMeet(id) {
  meets = meets.filter(m => m.id !== id);
  save();
  render();
}
function approveMeet(id) {

  const meet = meets.find(m => m.id === id);

  if (!meet) return;

  meet.status = "approved";

  save();

  render();

}
function approveMeet(id) {

  const meet = meets.find(m => m.id === id);

  if (!meet) return;

  meet.status = "approved";

  save();

  render();
}
// =====================
// EDIT
// =====================
function startEdit(id) {
  const meet = meets.find(m => m.id === id);
  if (!meet) return;

  document.getElementById("name").value = meet.name;
  document.getElementById("date").value = meet.date;
  document.getElementById("location").value = meet.location;

  editingId = id;
  switchTab("add");
}

// =====================
// MAP INIT
// =====================
function initMap() {
  if (!mapInstance) {
    mapInstance = L.map("mapView").setView([50.268, -5.052], 9);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap"
    }).addTo(mapInstance);
  }
}

// =====================
// MAP PINS
// =====================
function updateMapPins() {
  if (!mapInstance) return;

  markers.forEach(m => mapInstance.removeLayer(m));
  markers = [];

  meets.forEach(meet => {
    const coords = geocodeLocation(meet.location);
    if (!coords) return;

    const marker = L.marker(coords).addTo(mapInstance);

    marker.bindPopup(`
      <b>${meet.name}</b><br>
      📍 ${meet.location}<br>
      📅 ${meet.date}<br>
      👥 ${meet.attendees.length} riders
    `);

    markers.push(marker);
  });
}

// =====================
// IMPROVED GEOCODE
// =====================
function geocodeLocation(location) {
  if (!location) return null;

  const map = {
    bodmin: [50.4715, -4.7243],
    newquay: [50.4155, -5.0737],
    truro: [50.2632, -5.0510],
    cornwall: [50.2660, -5.0527],
    plymouth: [50.3755, -4.1427],
    exeter: [50.7184, -3.5339]
  };

  const key = location.toLowerCase();

  for (let k in map) {
    if (key.includes(k)) return map[k];
  }

  // fallback so map never breaks
  return [50.268, -5.052];
}

// =====================
// ATTENDANCE
// =====================
function toggleGoing(id) {
  const meet = meets.find(m => m.id === id);
  if (!meet) return;

  const exists = meet.attendees.find(a => a.name === window.currentUser);

  if (!exists) {
    meet.attendees.push({
      name: window.currentUser,
      joined: new Date().toISOString()
    });
  } else {
    meet.attendees = meet.attendees.filter(a => a.name !== window.currentUser);
  }

  save();
  render();
}

// =====================
// SHARE
// =====================
function shareMeet(id) {
  const meet = meets.find(m => m.id === id);
  if (!meet) return;

  const text = `🏍 ${meet.name}
📅 ${meet.date}
📍 ${meet.location}
👥 ${meet.attendees.length} riders`;

  if (navigator.share) {
    navigator.share({ title: "Bike Meet", text });
  } else {
    navigator.clipboard.writeText(text);
    alert("Copied!");
  }
}

// =====================
// VIEW
// =====================
function viewMeet(id) {
  const meet = meets.find(m => m.id === id);
  if (!meet) return;

  document.getElementById("modalTitle").innerText = meet.name;
  document.getElementById("modalDate").innerText = meet.date;
  document.getElementById("modalLocation").innerText = meet.location;
  document.getElementById("modalGoing").innerText = meet.attendees.length;

  document.getElementById("modal").style.display = "block";
}

function closeModal() {
  document.getElementById("modal").style.display = "none";
}

// =====================
// RENDER
// =====================
function render() {

  const list = document.getElementById("list");
  const search = document.getElementById("search");

  if (!list) return;

  const query = search ? search.value.toLowerCase() : "";

const filtered = meets.filter(m =>
  m.name.toLowerCase().includes(query) ||
  m.location.toLowerCase().includes(query)
);

  const now = new Date();

  const upcoming = filtered.filter(m => new Date(m.date) >= now);
  const past = filtered.filter(m => new Date(m.date) < now);

  list.innerHTML = "";

  if (upcoming.length) {
    const h = document.createElement("h3");
   h.textContent = "🔥 Next Rides";
    list.appendChild(h);

    upcoming.forEach(m => list.appendChild(createMeetCard(m)));
  }

  if (past.length) {
    const h = document.createElement("h3");
    h.textContent = "📍 Recently Passed Rides";
    list.appendChild(h);

    past.forEach(m => list.appendChild(createMeetCard(m)));
  }
  list.scrollTop = 0;
}

// =====================
// CARD
// =====================

function createMeetCard(m) {
  const div = document.createElement("div");
  div.className = "meet";
  div.onclick = () => viewMeet(m.id);

  div.innerHTML = `
  ${m.meetImage ? `
<img class="meet-photo"
     src="${m.meetImage}">
` : ""}
  <div class="meet-header">
  <div class="meet-title">${m.name}</div>
  <div class="meet-date">${m.date}</div>
</div>

<div class="meet-type">
  ${m.meetType || "Ride Out"}
</div>

${m.status === "approved"

? `<div class="verified">
      ✅ Verified Meet
   </div>`

: `<div class="verified pending">
      ⏳ Pending Approval
   </div>`
}
    <div class="meet-body">
  👤 Organiser: 
  <span class="clickable-rider"
    onclick="event.stopPropagation(); viewRider('${m.organiser}')">
    ${m.organiser}
  </span>
</div><div class="meet-body">
  📍 ${m.location}<br>
  📝 ${m.description || "No ride description yet."}
</div>

<div class="meet-going">
  👥 ${m.attendees.length} riders going
</div>


<div class="attendee-list"></div>
<br><br>

   <div class="meet-actions">
${window.isAdmin && m.status !== "approved" ? `
<button
onclick="event.stopPropagation();
approveMeet(${m.id})">

Approve

</button>
` : ""}
  <button
 onclick="event.stopPropagation();
 toggleGoing(${m.id})">

 ${m.attendees.some(
   a => a.name === window.currentUser
 ) ? "✓ Going" : "Join"}

</button>
  <button onclick="event.stopPropagation(); shareMeet(${m.id})">Share</button>
  <button onclick="event.stopPropagation(); startEdit(${m.id})">Edit</button>
  <button onclick="event.stopPropagation(); deleteMeet(${m.id})">Delete</button>
</div>
  `;

  return div;
}

// =====================
// INIT
// =====================
window.addEventListener("load", () => {
  switchTab("home");
});
function viewRider(name) {
  const riderMeets = meets.filter(m =>
    m.attendees.some(a => a.name === name)
  );

  const totalRides = riderMeets.length;

  const lastRide = riderMeets.length
    ? riderMeets[riderMeets.length - 1]
    : null;

  document.getElementById("riderName").innerText = name;

 const organised =
  meets.filter(
    m => m.organiser === name
  ).length;

document.getElementById("riderStats")
.innerHTML = `

🏍️ Total rides:
<b>${totalRides}</b><br><br>

⭐ Meets organised:
<b>${organised}</b><br><br>

📍 Last ride:
<b>${lastRide ? lastRide.name : "None"}</b><br><br>

📅 Last seen:
<b>${lastRide ? lastRide.date : "—"}</b>

`;

  const modal = document.getElementById("riderModal");
  if (modal) modal.style.display = "block";
}
function clearForm() {
  const name = document.getElementById("name");
  const date = document.getElementById("date");
  const location = document.getElementById("location");
  const description = document.getElementById("description");

  if (name) name.value = "";
  if (date) date.value = "";
  if (location) location.value = "";
  if (description) description.value = "";
}
function closeRider() {
  const modal = document.getElementById("riderModal");
  if (modal) modal.style.display = "none";
}
document.addEventListener("click", function (e) {
  const modal = document.getElementById("riderModal");

  if (!modal || modal.style.display !== "block") return;

  if (e.target === modal) {
    modal.style.display = "none";
  }
});
function closeRider() {
  const modal = document.getElementById("riderModal");
  if (modal) modal.style.display = "none";
}

function openAllOnMap() {

  switchTab("map");

  setTimeout(() => {

    if (mapInstance) {

      updateMapPins();

      mapInstance.invalidateSize(true);

    }

  }, 300);

}
