/* dashboard.js
   - Ambil session dari localStorage (key: sitta_loggedin)
   - Baca orders dari localStorage (key: sitta_orders)
   - Render UI, ringkasan, dan daftar status
   - Beri helper untuk add/clear demo orders
*/

(function(){
  const KEY_SESSION = 'sitta_loggedin';
  const KEY_ORDERS = 'sitta_orders';

  const userData = JSON.parse(localStorage.getItem(KEY_SESSION) || 'null');

  // elemen
  const welcomeText = document.getElementById('welcomeText');
  const userInfo = document.getElementById('userInfo');
  const statusList = document.getElementById('statusList');
  const summaryList = document.getElementById('summaryList');
  const logoutBtn = document.getElementById('logoutBtn');
  const btnRefresh = document.getElementById('btnRefresh');
  const btnAddDemo = document.getElementById('btnAddDemo');
  const btnClearDemo = document.getElementById('btnClearDemo');

  if(!userData){
    // no session -> redirect to login
    alert('Sesi tidak ditemukan. Silakan login dulu.');
    window.location.href = 'index.html';
    return;
  }

  // tampilkan data user
  const nama = userData.name || (userData.email ? userData.email.split('@')[0] : 'Mahasiswa');
  welcomeText.textContent = `Halo, ${nama}! Selamat datang kembali 👋`;
  userInfo.innerHTML = `
    <p><strong>Nama:</strong> ${nama}</p>
    <p><strong>NIM:</strong> ${userData.nim || '-'}</p>
    <p class="small"><strong>Email:</strong> ${userData.email || '-'}</p>
  `;

  // orders helper
  function readOrders(){
    try { return JSON.parse(localStorage.getItem(KEY_ORDERS) || '[]'); }
    catch(e){ return []; }
  }
  function writeOrders(list){ localStorage.setItem(KEY_ORDERS, JSON.stringify(list)); }

  // default demo orders (if empty)
  function ensureDemo(){
    const list = readOrders();
    const existsForUser = list.some(o => o.userEmail === userData.email);
    if(!existsForUser){
      const demo = [
        { id: 101, userEmail: userData.email, title: "Bahan Ajar Algoritma", statusCode: 0 },
        { id: 102, userEmail: userData.email, title: "Bahan Ajar Sistem Informasi", statusCode: 1 },
        { id: 103, userEmail: userData.email, title: "Bahan Ajar Jaringan", statusCode: 2 }
      ];
      writeOrders(list.concat(demo));
    }
  }

  ensureDemo();

  // status mapping
  const STATUS = [
    { code:0, text:'Belum bayar', cls:'status-red' },
    { code:1, text:'Sedang disiapkan petugas', cls:'status-yellow' },
    { code:2, text:'Bahan ajar dalam pengiriman', cls:'status-orange' },
    { code:3, text:'Bahan ajar sampai ke alamat tujuan', cls:'status-green' }
  ];

  function getStatusInfo(code){
    return STATUS.find(s => s.code === code) || { text:'Unknown', cls:'' };
  }

  // render fungsi
  function render(){
    const all = readOrders();
    const orders = all.filter(o => o.userEmail === userData.email);

    // summary counts
    const counts = STATUS.reduce((acc,s)=>{ acc[s.code]=0; return acc; }, {});
    orders.forEach(o => { counts[o.statusCode] = (counts[o.statusCode] || 0) + 1; });

    // render summary
    summaryList.innerHTML = '';
    STATUS.forEach(s => {
      const el = document.createElement('div');
      el.className = 'status-card';
      el.style.display = 'flex';
      el.style.justifyContent = 'space-between';
      el.style.alignItems = 'center';
      el.innerHTML = `<div class="status-title">${s.text}</div><div class="status-badge ${s.cls}">${counts[s.code] || 0}</div>`;
      summaryList.appendChild(el);
    });

    // render detailed list
    statusList.innerHTML = '';
    if(orders.length === 0){
      const empty = document.createElement('div');
      empty.className = 'status-card';
      empty.innerHTML = `<div class="status-title">Belum ada pesanan</div><div class="small">Silakan lakukan pemesanan bahan ajar.</div>`;
      statusList.appendChild(empty);
      return;
    }

    orders.forEach(o => {
      const si = getStatusInfo(o.statusCode);
      const card = document.createElement('div');
      card.className = 'status-card';
      card.innerHTML = `
        <div>
          <div class="status-title">${o.title}</div>
          <div class="small">Kode Pesanan: #${o.id}</div>
        </div>
        <div>
          <div class="status-badge ${si.cls}">${si.text}</div>
        </div>
      `;
      statusList.appendChild(card);
    });
  }

  // actions
  btnRefresh.addEventListener('click', () => {
    render();
    btnRefresh.textContent = 'Refreshed ✓';
    setTimeout(()=> btnRefresh.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh', 800);
  });

  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem(KEY_SESSION);
    window.location.href = 'index.html';
  });

  // Add demo order (random)
  btnAddDemo.addEventListener('click', () => {
    const list = readOrders();
    const newOrder = {
      id: Date.now(),
      userEmail: userData.email,
      title: `Bahan Ajar Demo #${Math.floor(Math.random()*9000)+1000}`,
      statusCode: 0
    };
    list.push(newOrder);
    writeOrders(list);
    render();
  });

  // Clear all orders of this user (demo)
  btnClearDemo.addEventListener('click', () => {
    let list = readOrders();
    list = list.filter(o => o.userEmail !== userData.email);
    writeOrders(list);
    render();
  });

  // initial render
  render();

  // expose quick helpers for dev testing in console (optional)
  window._sitta = {
    readOrders, writeOrders, render,
    setOrderStatus: function(id, statusCode){
      const list = readOrders();
      const idx = list.findIndex(o => o.id === id);
      if(idx>-1){ list[idx].statusCode = statusCode; writeOrders(list); render(); }
    }
  };
})();
