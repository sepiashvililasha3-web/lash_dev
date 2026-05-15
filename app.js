const API = 'https://hotelbooking.stepprojects.ge/api';

let allRooms    = [];
let allHotels   = [];
let allRoomTypes = [];
let selectedRoom = null;

function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  const pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');

  const navEl = document.querySelector(`.nav-link[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (page === 'rooms')    initRoomsPage();
  if (page === 'hotels')   initHotelsPage();
  if (page === 'bookings') initBookingsPage();
}

const hamburger = document.getElementById('hamburger');
const navLinks  = document.querySelector('.nav-links');

hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});

document.addEventListener('click', e => {
  if (!e.target.closest('#navbar')) {
    navLinks.classList.remove('open');
  }
});

document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    navLinks.classList.remove('open'); 
    navigate(link.dataset.page);
  });
});

document.querySelectorAll('[data-page]').forEach(el => {
  if (!el.classList.contains('nav-link')) {
    el.addEventListener('click', () => navigate(el.dataset.page));
  }
});

function getRoomImage(room) {
  if (room.images && room.images.length > 0) {
    return room.images[0].source;
  }
  return null;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function buildRoomCard(room, compact = false) {
  const img = getRoomImage(room);
  const available = room.available !== false;

  return `
    <div class="room-card" data-room-id="${room.id}">
      ${img
        ? `<img class="room-card-img" src="${img}" alt="${room.name}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" /><div class="room-img-placeholder" style="display:none">🛏️</div>`
        : `<div class="room-img-placeholder">🛏️</div>`
      }
      <div class="room-card-body">
        <h3>${room.name || 'Room #' + room.id}</h3>
        <div class="room-card-meta">
          <span>👤 Max ${room.maximumGuests || 1} guest${room.maximumGuests > 1 ? 's' : ''}</span>
          <span class="room-badge ${available ? 'badge-available' : 'badge-unavailable'}">
            ${available ? '● Available' : '● Booked'}
          </span>
        </div>
        <div class="room-price">€${room.pricePerNight}<span style="font-size:0.75rem;font-weight:300;color:var(--text-dim)"> /night</span></div>
      </div>
      <div class="room-card-footer">
        <button class="btn-primary full-width" onclick="openBookingModal(${room.id})">Book Now</button>
      </div>
    </div>`;
}

async function initHomePage() {
  try {
    const res = await fetch(`${API}/Rooms/GetAll`);
    allRooms = await res.json();
    const featured = allRooms.slice(0, 3);
    const grid = document.getElementById('home-rooms-grid');
    grid.innerHTML = featured.map(r => buildRoomCard(r)).join('');
    attachRoomCardListeners(grid);
  } catch (e) {
    document.getElementById('home-rooms-grid').innerHTML = '<p class="empty-msg">Could not load rooms.</p>';
  }
}

async function initRoomsPage() {
  if (allRoomTypes.length === 0) {
    try {
      const res = await fetch(`${API}/Rooms/GetRoomTypes`);
      allRoomTypes = await res.json();
      const sel = document.getElementById('filter-type');
      allRoomTypes.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = t.name;
        sel.appendChild(opt);
      });
    } catch(e) {}
  }

  if (allRooms.length === 0) {
    try {
      const res = await fetch(`${API}/Rooms/GetAll`);
      allRooms = await res.json();
    } catch(e) {}
  }

  renderRooms(allRooms);
}

function renderRooms(rooms) {
  const grid = document.getElementById('rooms-grid');
  if (!rooms || rooms.length === 0) {
    grid.innerHTML = '<p class="empty-msg" style="grid-column:1/-1">No rooms found matching your criteria.</p>';
    return;
  }
  grid.innerHTML = rooms.map(r => buildRoomCard(r)).join('');
  attachRoomCardListeners(grid);
}

function attachRoomCardListeners(container) {
  container.querySelectorAll('.room-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      openBookingModal(parseInt(card.dataset.roomId));
    });
  });
}

document.getElementById('btn-filter').addEventListener('click', async () => {
  const typeId    = document.getElementById('filter-type').value;
  const priceFrom = document.getElementById('filter-price-from').value;
  const priceTo   = document.getElementById('filter-price-to').value;
  const guests    = document.getElementById('filter-guests').value;
  const checkin   = document.getElementById('filter-checkin').value;
  const checkout  = document.getElementById('filter-checkout').value;

  const body = {};
  if (typeId)    body.roomTypeId    = parseInt(typeId);
  if (priceFrom) body.priceFrom     = parseInt(priceFrom);
  if (priceTo)   body.priceTo       = parseInt(priceTo);
  if (guests)    body.maximumGuests = parseInt(guests);
  if (checkin)   body.checkIn       = new Date(checkin).toISOString();
  if (checkout)  body.checkOut      = new Date(checkout).toISOString();

  const grid = document.getElementById('rooms-grid');
  grid.innerHTML = '<div class="room-skeleton"></div><div class="room-skeleton"></div><div class="room-skeleton"></div>';

  try {
    const res = await fetch(`${API}/Rooms/GetFiltered`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const rooms = await res.json();
    renderRooms(rooms);
  } catch(e) {
    grid.innerHTML = '<p class="empty-msg" style="grid-column:1/-1">Error fetching rooms.</p>';
  }
});

document.getElementById('btn-reset').addEventListener('click', () => {
  document.getElementById('filter-type').value      = '';
  document.getElementById('filter-price-from').value = '';
  document.getElementById('filter-price-to').value   = '';
  document.getElementById('filter-guests').value     = '';
  document.getElementById('filter-checkin').value    = '';
  document.getElementById('filter-checkout').value   = '';
  renderRooms(allRooms);
});

async function initHotelsPage() {
  const grid = document.getElementById('hotels-grid');
  grid.innerHTML = '<div class="room-skeleton"></div><div class="room-skeleton"></div><div class="room-skeleton"></div>';

  try {
    if (allHotels.length === 0) {
      const res = await fetch(`${API}/Hotels/GetAll`);
      allHotels = await res.json();
    }

    const cities = [...new Set(allHotels.map(h => h.city).filter(Boolean))];
    const tabContainer = document.getElementById('city-tabs');
    tabContainer.innerHTML = '<button class="city-tab active" data-city="">All Cities</button>';
    cities.forEach(city => {
      const btn = document.createElement('button');
      btn.className = 'city-tab';
      btn.dataset.city = city;
      btn.textContent = city;
      tabContainer.appendChild(btn);
    });

    tabContainer.querySelectorAll('.city-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        tabContainer.querySelectorAll('.city-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const city = tab.dataset.city;
        const filtered = city ? allHotels.filter(h => h.city === city) : allHotels;
        renderHotels(filtered);
      });
    });

    renderHotels(allHotels);
  } catch(e) {
    grid.innerHTML = '<p class="empty-msg" style="grid-column:1/-1">Could not load hotels.</p>';
  }
}

function renderHotels(hotels) {
  const grid = document.getElementById('hotels-grid');
  if (!hotels || hotels.length === 0) {
    grid.innerHTML = '<p class="empty-msg" style="grid-column:1/-1">No hotels found.</p>';
    return;
  }

  grid.innerHTML = hotels.map(h => `
    <div class="hotel-card" data-hotel-id="${h.id}">
      ${h.featuredImage
        ? `<img class="hotel-card-img" src="${h.featuredImage}" alt="${h.name}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" /><div class="hotel-img-placeholder" style="display:none">🏨</div>`
        : `<div class="hotel-img-placeholder">🏨</div>`
      }
      <div class="hotel-card-body">
        <p class="hotel-city">${h.city || ''}</p>
        <h3>${h.name || 'Hotel #' + h.id}</h3>
        <p class="hotel-address">📍 ${h.address || 'Address not available'}</p>
        <button class="btn-primary" onclick="openHotelModal(${h.id})">View Rooms</button>
      </div>
    </div>`).join('');

  grid.querySelectorAll('.hotel-card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.tagName === 'BUTTON') return;
      openHotelModal(parseInt(card.dataset.hotelId));
    });
  });
}

async function openHotelModal(hotelId) {
  const modal = document.getElementById('hotel-modal');
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  try {
    const res = await fetch(`${API}/Hotels/GetHotel/${hotelId}`);
    const hotel = await res.json();

    document.getElementById('hotel-modal-name').textContent    = hotel.name || 'Hotel';
    document.getElementById('hotel-modal-address').textContent = '📍 ' + (hotel.address || '—');
    document.getElementById('hotel-modal-city').textContent    = '🏙️ ' + (hotel.city || '—');

    const imgEl = document.getElementById('hotel-modal-img');
    if (hotel.featuredImage) {
      imgEl.src = hotel.featuredImage;
      imgEl.style.display = 'block';
    } else {
      imgEl.style.display = 'none';
    }

    const roomsGrid = document.getElementById('hotel-modal-rooms-grid');
    if (hotel.rooms && hotel.rooms.length > 0) {
      roomsGrid.innerHTML = hotel.rooms.map(r => buildRoomCard(r)).join('');
      attachRoomCardListeners(roomsGrid);
    } else {
      roomsGrid.innerHTML = '<p class="empty-msg">No rooms available in this hotel.</p>';
    }
  } catch(e) {
    document.getElementById('hotel-modal-name').textContent = 'Error loading hotel.';
  }
}

document.getElementById('hotel-modal-close').addEventListener('click', () => {
  document.getElementById('hotel-modal').style.display = 'none';
  document.body.style.overflow = '';
});

document.getElementById('hotel-modal').addEventListener('click', e => {
  if (e.target === document.getElementById('hotel-modal')) {
    document.getElementById('hotel-modal').style.display = 'none';
    document.body.style.overflow = '';
  }
});

async function openBookingModal(roomId) {
  let room = allRooms.find(r => r.id === roomId);

  if (!room) {
    try {
      const res = await fetch(`${API}/Rooms/GetRoom/${roomId}`);
      const data = await res.json();
      room = Array.isArray(data) ? data[0] : data;
    } catch(e) { return; }
  }

  selectedRoom = room;

  document.getElementById('hotel-modal').style.display = 'none';

  const modal = document.getElementById('booking-modal');
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  document.getElementById('modal-room-name').textContent  = room.name || 'Room #' + room.id;
  document.getElementById('modal-room-price').textContent = `€${room.pricePerNight} / night`;
  document.getElementById('modal-room-guests').textContent = `👤 Max ${room.maximumGuests || 1} guest${room.maximumGuests > 1 ? 's' : ''}`;

  const img = getRoomImage(room);
  const imgEl = document.getElementById('modal-room-img');
  imgEl.src = img || '';
  imgEl.style.background = img ? '' : 'linear-gradient(135deg, var(--dark-3), var(--mid))';
  if (!img) imgEl.src = 'https://via.placeholder.com/400x500/1a1916/c9a84c?text=🛏️';

  document.getElementById('book-name').value     = '';
  document.getElementById('book-phone').value    = '';
  document.getElementById('book-checkin').value  = '';
  document.getElementById('book-checkout').value = '';
  document.getElementById('modal-total-price').textContent = '€0';
  document.getElementById('booking-msg').textContent = '';
  document.getElementById('booking-msg').className   = 'booking-msg';
}

['book-checkin', 'book-checkout'].forEach(id => {
  document.getElementById(id).addEventListener('change', calculateTotal);
});

function calculateTotal() {
  if (!selectedRoom) return;
  const ci = document.getElementById('book-checkin').value;
  const co = document.getElementById('book-checkout').value;
  if (!ci || !co) { document.getElementById('modal-total-price').textContent = '€0'; return; }
  const nights = Math.max(0, Math.round((new Date(co) - new Date(ci)) / 86400000));
  const total  = nights * (selectedRoom.pricePerNight || 0);
  document.getElementById('modal-total-price').textContent = `€${total}`;
}

document.getElementById('btn-book-confirm').addEventListener('click', async () => {
  const name    = document.getElementById('book-name').value.trim();
  const phone   = document.getElementById('book-phone').value.trim();
  const checkin = document.getElementById('book-checkin').value;
  const checkout= document.getElementById('book-checkout').value;
  const msgEl   = document.getElementById('booking-msg');

  if (!name || !phone || !checkin || !checkout) {
    msgEl.textContent = 'Please fill in all fields.';
    msgEl.className = 'booking-msg error';
    return;
  }

  if (new Date(checkout) <= new Date(checkin)) {
    msgEl.textContent = 'Check-out must be after check-in.';
    msgEl.className = 'booking-msg error';
    return;
  }

  const nights = Math.round((new Date(checkout) - new Date(checkin)) / 86400000);
  const total  = nights * (selectedRoom.pricePerNight || 0);

  const payload = {
    roomID:        selectedRoom.id,
    checkInDate:   new Date(checkin).toISOString(),
    checkOutDate:  new Date(checkout).toISOString(),
    totalPrice:    total,
    isConfirmed:   true,
    customerName:  name,
    customerPhone: phone,
    customerId:    Date.now().toString()
  };

  const btn = document.getElementById('btn-book-confirm');
  btn.textContent = 'Processing...';
  btn.disabled = true;

  try {
    const res = await fetch(`${API}/Booking`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      msgEl.textContent = '✅ Booking confirmed! Check your bookings page.';
      msgEl.className = 'booking-msg success';
      btn.textContent = 'Booked!';
    } else {
      throw new Error('Server error');
    }
  } catch(e) {
    msgEl.textContent = '❌ Booking failed. Please try again.';
    msgEl.className = 'booking-msg error';
    btn.textContent = 'Confirm Booking';
    btn.disabled = false;
  }
});

document.getElementById('modal-close').addEventListener('click', () => {
  document.getElementById('booking-modal').style.display = 'none';
  document.body.style.overflow = '';
  selectedRoom = null;
});

document.getElementById('booking-modal').addEventListener('click', e => {
  if (e.target === document.getElementById('booking-modal')) {
    document.getElementById('booking-modal').style.display = 'none';
    document.body.style.overflow = '';
    selectedRoom = null;
  }
});

async function initBookingsPage() {
  const tbody  = document.getElementById('bookings-body');
  const table  = document.getElementById('bookings-table');
  const empty  = document.getElementById('bookings-empty');

  empty.textContent = 'Loading bookings...';
  table.style.display = 'none';

  try {
    const [bookingsRes, hotelsRes, roomsRes] = await Promise.all([
      fetch(`${API}/Booking`),
      allHotels.length ? Promise.resolve({ json: () => allHotels }) : fetch(`${API}/Hotels/GetAll`),
      allRooms.length  ? Promise.resolve({ json: () => allRooms  }) : fetch(`${API}/Rooms/GetAll`)
    ]);

    const bookings = await bookingsRes.json();
    if (!allHotels.length) allHotels = await hotelsRes.json();
    if (!allRooms.length)  allRooms  = await roomsRes.json();

    if (!bookings || bookings.length === 0) {
      empty.textContent = 'No bookings found.';
      return;
    }

    const roomMap  = {};
    const hotelMap = {};
    allRooms.forEach(r => roomMap[r.id] = r);
    allHotels.forEach(h => {
      hotelMap[h.id] = h;
      if (h.rooms) h.rooms.forEach(r => { if (!roomMap[r.id]) roomMap[r.id] = r; });
    });

    tbody.innerHTML = bookings.map(b => {
      const room  = roomMap[b.roomID]  || {};
      const hotel = hotelMap[room.hotelId] || {};
      return `
        <tr id="booking-row-${b.id}">
          <td>${hotel.name  || '—'}</td>
          <td>${room.name   || 'Room #' + b.roomID}</td>
          <td>${b.customerName || '—'}</td>
          <td><span class="status-badge status-booked">Booked</span></td>
          <td>${formatDate(b.checkInDate)}</td>
          <td>${formatDate(b.checkOutDate)}</td>
          <td>€${b.totalPrice || 0}</td>
          <td><button class="btn-cancel" onclick="cancelBooking(${b.id})">Cancel</button></td>
        </tr>`;
    }).join('');

    empty.style.display = 'none';
    table.style.display = 'table';
  } catch(e) {
    empty.textContent = 'Error loading bookings.';
  }
}

async function cancelBooking(bookingId) {
  if (!confirm('Are you sure you want to cancel this booking?')) return;

  try {
    const res = await fetch(`${API}/Booking/${bookingId}`, { method: 'DELETE' });
    if (res.ok) {
      const row = document.getElementById('booking-row-' + bookingId);
      if (row) {
        const statusCell = row.querySelector('.status-badge');
        if (statusCell) {
          statusCell.className = 'status-badge status-cancelled';
          statusCell.textContent = 'Cancelled';
        }
        const cancelBtn = row.querySelector('.btn-cancel');
        if (cancelBtn) cancelBtn.remove();
      }
    } else {
      alert('Could not cancel booking. Please try again.');
    }
  } catch(e) {
    alert('Error cancelling booking.');
  }
}
initHomePage();