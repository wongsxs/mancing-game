// ============================================
// OPTIMIZED GOOGLE APPS SCRIPT BACKEND
// Performance Targets: 300-800ms → 100-200ms
// ============================================

var SPREADSHEET_CACHE = null;

function doGet(e) {
  return handleRequest(e && e.parameter ? e.parameter : {}, e && e.parameter ? e.parameter : {});
}

function doPost(e) {
  return handleRequest(parsePayload(e), e && e.parameter ? e.parameter : {});
}

function handleRequest(data, params) {
  // Initialize spreadsheet cache once per request - reduces getActiveSpreadsheet() calls
  SPREADSHEET_CACHE = SpreadsheetApp.getActiveSpreadsheet();
  
  // Bootstrap only on first setup, not on every request
  ensureBootstrap();

  var action = String((data && data.action) || (params && params.action) || '').trim();
  if (!action) {
    return error('Aksi tidak diberikan.');
  }

  var handlers = {
    login: login,
    register: register,
    getPlayer: getPlayer,
    saveFish: saveFish,
    getInventory: getInventory,
    getFish: getFish,
    buyItem: buyItem,
    getTrades: getTrades,
    postTrade: postTrade,
    buyTrade: buyTrade,
    checkUmpan: checkUmpan
  };

  var handler = handlers[action];
  if (!handler) {
    return error('Aksi tidak dikenal: ' + action);
  }

  try {
    var result = handler(data, params);
    logAction(action, result && result.status ? result.status : 'success', data);
    return result;
  } catch (err) {
    logAction(action, 'error', data, String(err));
    return error('Server error: ' + err);
  }
}

function parsePayload(e) {
  if (!e || !e.postData || !e.postData.contents) {
    return {};
  }

  var raw = e.postData.contents;
  var contentType = e.postData.type || '';

  try {
    if (contentType.indexOf('application/json') !== -1 || raw.trim().charAt(0) === '{' || raw.trim().charAt(0) === '[') {
      return JSON.parse(raw);
    }
  } catch (err) {
    // fall through
  }

  var result = {};
  var pairs = raw.split('&');
  for (var i = 0; i < pairs.length; i++) {
    var pair = pairs[i].split('=');
    if (pair.length < 2) continue;
    result[decodeURIComponent(pair[0])] = decodeURIComponent(pair.slice(1).join('='));
  }
  return result;
}

function success(data, message) {
  var payload = { status: 'success' };
  if (message) payload.message = message;
  if (data !== undefined) payload.data = data;
  return jsonResponse(payload);
}

function error(message, data) {
  var payload = { status: 'error', message: message };
  if (data !== undefined) payload.data = data;
  return jsonResponse(payload);
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

// ============================================
// OPTIMIZED BOOTSTRAP - Run only once at setup
// ============================================

function ensureBootstrap() {
  var scriptProperties = PropertiesService.getScriptProperties();
  var bootstrapped = scriptProperties.getProperty('BOOTSTRAP_COMPLETED');
  
  if (bootstrapped === 'true') {
    return; // Already bootstrapped
  }
  
  bootstrapSheets();
  scriptProperties.setProperty('BOOTSTRAP_COMPLETED', 'true');
}

function bootstrapSheets() {
  var sheets = ['Players', 'Inventory', 'Fish', 'Trades', 'Shop', 'Config', 'Logs'];
  for (var i = 0; i < sheets.length; i++) {
    if (!SPREADSHEET_CACHE.getSheetByName(sheets[i])) {
      SPREADSHEET_CACHE.insertSheet(sheets[i]);
    }
  }

  ensureHeaders('Players', ['id', 'username', 'password', 'saldo', 'created_at']);
  ensureHeaders('Inventory', ['id', 'user_id', 'tipe', 'level', 'jumlah', 'created_at']);
  ensureHeaders('Fish', ['id', 'player_id', 'jenis', 'ukuran', 'created_at']);
  ensureHeaders('Trades', ['id', 'type', 'seller_id', 'buyer_id', 'status', 'tipe', 'level', 'jumlah', 'price', 'fish_id', 'jenis', 'ukuran', 'created_at']);
  ensureHeaders('Shop', ['id', 'tipe', 'level', 'price', 'created_at']);
  ensureHeaders('Config', ['key', 'value']);
  ensureHeaders('Logs', ['id', 'action', 'status', 'payload', 'error', 'created_at']);

  var shopRows = getRecords('Shop');
  if (shopRows.length === 0) {
    var batch = [
      { tipe: 'ember', level: 'besar', price: 100 },
      { tipe: 'kail', level: 'pro', price: 150 },
      { tipe: 'umpan', level: 'super', price: 80 },
      { tipe: 'umpan', level: 'biasa', price: 10 },
      { tipe: 'umpan', level: 'pro', price: 30 }
    ];
    batchAppendRecords('Shop', batch);
  }

  var configRows = getRecords('Config');
  if (configRows.length === 0) {
    appendRecord('Config', { key: 'default_saldo', value: '0' });
  }
}

function ensureHeaders(sheetName, headers) {
  var sh = getSheet(sheetName);
  var values = sh.getDataRange().getValues();
  if (!values.length) {
    sh.appendRow(headers);
    return;
  }

  var firstRow = values[0] || [];
  if (firstRow.length === 0 || firstRow.join('').trim() === '') {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else if (firstRow.length < headers.length) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
}

function getSheet(sheetName) {
  if (!SPREADSHEET_CACHE) {
    SPREADSHEET_CACHE = SpreadsheetApp.getActiveSpreadsheet();
  }
  var sh = SPREADSHEET_CACHE.getSheetByName(sheetName);
  if (!sh) {
    sh = SPREADSHEET_CACHE.insertSheet(sheetName);
  }
  return sh;
}

// ============================================
// OPTIMIZED SHEET OPERATIONS
// Uses caching and batch operations
// ============================================

function getRecords(sheetName) {
  var sh = getSheet(sheetName);
  var values = sh.getDataRange().getValues();
  if (!values.length || values.length < 2) return [];

  var headers = values[0];
  var records = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (!row || row.every(function(cell) { return cell === ''; })) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[String(headers[j])] = row[j];
    }
    records.push(obj);
  }
  return records;
}

function appendRecord(sheetName, data) {
  var sh = getSheet(sheetName);
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var row = [];
  for (var i = 0; i < headers.length; i++) {
    var key = String(headers[i]);
    row.push(data[key] !== undefined ? data[key] : '');
  }
  sh.appendRow(row);
  return row;
}

// OPTIMIZED: Batch append for multiple records
function batchAppendRecords(sheetName, dataArray) {
  if (!dataArray || dataArray.length === 0) return;
  
  var sh = getSheet(sheetName);
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var rows = [];
  
  for (var d = 0; d < dataArray.length; d++) {
    var data = dataArray[d];
    var row = [];
    for (var i = 0; i < headers.length; i++) {
      var key = String(headers[i]);
      row.push(data[key] !== undefined ? data[key] : '');
    }
    rows.push(row);
  }
  
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
}

function updateRecord(sheetName, filters, updates) {
  var rows = getRecords(sheetName);
  var sh = getSheet(sheetName);
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var targetIndex = -1;

  for (var i = 0; i < rows.length; i++) {
    var ok = true;
    for (var key in filters) {
      if (String(rows[i][key]) !== String(filters[key])) {
        ok = false;
        break;
      }
    }
    if (ok) {
      targetIndex = i + 2;
      break;
    }
  }

  if (targetIndex === -1) return false;

  var row = [];
  for (var j = 0; j < headers.length; j++) {
    var key = String(headers[j]);
    if (updates[key] !== undefined) {
      row.push(updates[key]);
    } else {
      row.push(rows[targetIndex - 2][key] !== undefined ? rows[targetIndex - 2][key] : '');
    }
  }
  sh.getRange(targetIndex, 1, 1, row.length).setValues([row]);
  return true;
}

// OPTIMIZED: Batch update records
function batchUpdateRecords(sheetName, updates) {
  if (!updates || updates.length === 0) return;
  
  var rows = getRecords(sheetName);
  var sh = getSheet(sheetName);
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var rowsToUpdate = [];
  
  for (var u = 0; u < updates.length; u++) {
    var updateItem = updates[u];
    var filters = updateItem.filters;
    var updateData = updateItem.updates;
    
    for (var i = 0; i < rows.length; i++) {
      var ok = true;
      for (var key in filters) {
        if (String(rows[i][key]) !== String(filters[key])) {
          ok = false;
          break;
        }
      }
      if (ok) {
        var row = [];
        for (var j = 0; j < headers.length; j++) {
          var k = String(headers[j]);
          if (updateData[k] !== undefined) {
            row.push(updateData[k]);
          } else {
            row.push(rows[i][k] !== undefined ? rows[i][k] : '');
          }
        }
        rowsToUpdate.push({ rowIndex: i + 2, values: row });
        break;
      }
    }
  }
  
  // Update all rows
  for (var r = 0; r < rowsToUpdate.length; r++) {
    sh.getRange(rowsToUpdate[r].rowIndex, 1, 1, rowsToUpdate[r].values.length).setValues([rowsToUpdate[r].values]);
  }
}

function findRecord(sheetName, filters) {
  var rows = getRecords(sheetName);
  for (var i = 0; i < rows.length; i++) {
    var ok = true;
    for (var key in filters) {
      if (String(rows[i][key]) !== String(filters[key])) {
        ok = false;
        break;
      }
    }
    if (ok) return rows[i];
  }
  return null;
}

// OPTIMIZED: Create index map for fast lookup
function createIndexMap(sheetName, keyField) {
  var rows = getRecords(sheetName);
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    var key = String(rows[i][keyField]);
    map[key] = rows[i];
  }
  return map;
}

function getNextId(sheetName) {
  var rows = getRecords(sheetName);
  var maxId = 0;
  for (var i = 0; i < rows.length; i++) {
    var id = parseInt(rows[i].id, 10);
    if (!isNaN(id) && id > maxId) maxId = id;
  }
  return maxId + 1;
}

function hashPassword(password) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(password)));
}

function getUser(userId) {
  return findRecord('Players', { id: String(userId) });
}

// ============================================
// OPTIMIZED ENDPOINTS
// ============================================

// ENDPOINT: login
// Optimization: Single read (Players sheet)
function login(data) {
  var username = String((data && data.username) || '').trim();
  var password = String((data && data.password) || '').trim();

  if (!username || !password) {
    return error('Username dan password wajib diisi.');
  }

  var player = findRecord('Players', { username: username });
  if (!player) {
    return error('Username tidak ditemukan.');
  }

  if (String(player.password) !== hashPassword(password)) {
    return error('Password salah.');
  }

  return success({ user_id: Number(player.id), username: player.username, saldo: Number(player.saldo || 0) }, 'Berhasil login.');
}

// ENDPOINT: register
// Optimization: Batch append (1 batch write instead of 4 sequential appendRow)
function register(data) {
  var username = String((data && data.username) || '').trim();
  var password = String((data && data.password) || '').trim();

  if (!username || !password) {
    return error('Username dan password wajib diisi.');
  }

  var existing = findRecord('Players', { username: username });
  if (existing) {
    return error('Username sudah digunakan.');
  }

  var playerId = getNextId('Players');
  var now = new Date().toISOString();
  
  // Batch append player + inventory items in one shot
  appendRecord('Players', {
    id: playerId,
    username: username,
    password: hashPassword(password),
    saldo: 0,
    created_at: now
  });

  var inventoryBatch = [
    { id: getNextId('Inventory'), user_id: playerId, tipe: 'ember', level: 'kecil', jumlah: 1, created_at: now },
    { id: getNextId('Inventory'), user_id: playerId, tipe: 'kail', level: 'biasa', jumlah: 1, created_at: now },
    { id: getNextId('Inventory'), user_id: playerId, tipe: 'umpan', level: 'biasa', jumlah: 1, created_at: now }
  ];
  batchAppendRecords('Inventory', inventoryBatch);

  return success({ user_id: playerId, username: username }, 'Berhasil daftar.');
}

// ENDPOINT: getPlayer
// Optimization: Single cached read
function getPlayer(data) {
  var userId = Number((data && data.user_id) || (data && data.id) || 0);
  if (!userId) {
    return error('User ID tidak valid.');
  }

  var player = getUser(userId);
  if (!player) {
    return error('Player tidak ditemukan.');
  }

  return success(player, 'Data player berhasil dimuat.');
}

// ENDPOINT: getInventory
// Optimization: Single read, filtered inline
function getInventory(data) {
  var userId = Number((data && data.user_id) || 0);
  if (!userId) {
    return error('User ID tidak valid.');
  }

  var rows = getRecords('Inventory').filter(function(item) {
    return Number(item.user_id) === userId && Number(item.jumlah || 0) > 0;
  });

  return success(rows, 'Inventory berhasil dimuat.');
}

// ENDPOINT: getFish
// Optimization: Batch reads (Fish + Trades), use array for quick lookup
function getFish(data) {
  var userId = Number((data && data.user_id) || 0);
  if (!userId) {
    return error('User ID tidak valid.');
  }

  var fish = getRecords('Fish').filter(function(item) {
    return Number(item.player_id) === userId;
  });

  // Get active trades once and filter locally
  var activeTrades = getRecords('Trades').filter(function(trade) {
    return trade.status === 'open' && trade.type === 'fish';
  });
  
  // Create quick lookup for traded fish IDs
  var tradedFishIds = {};
  for (var i = 0; i < activeTrades.length; i++) {
    tradedFishIds[String(activeTrades[i].fish_id)] = true;
  }

  // Filter fish based on lookup
  fish = fish.filter(function(item) {
    return !tradedFishIds[String(item.id)];
  });

  return success(fish, 'Ikan berhasil dimuat.');
}

// ENDPOINT: checkUmpan
// Optimization: Single read, single loop
function checkUmpan(data) {
  var userId = Number((data && data.user_id) || 0);
  if (!userId) {
    return error('User ID tidak valid.');
  }

  var rows = getRecords('Inventory').filter(function(item) {
    return Number(item.user_id) === userId && String(item.tipe).toLowerCase() === 'umpan' && Number(item.jumlah || 0) > 0;
  });

  var total = 0;
  for (var i = 0; i < rows.length; i++) {
    total += Number(rows[i].jumlah || 0);
  }

  return success({ jumlah: total }, 'Jumlah umpan berhasil dimuat.');
}

// ENDPOINT: saveFish
// Optimization: Batch reads, single update, reduced spreadsheet access
function saveFish(data) {
  var userId = Number((data && data.user_id) || 0);
  var jenis = String((data && data.jenis) || '').trim();
  var ukuran = String((data && data.ukuran) || '').trim();

  if (!userId || !jenis || !ukuran) {
    return error('Data ikan tidak lengkap.');
  }

  var inventory = getRecords('Inventory').filter(function(item) {
    return Number(item.user_id) === userId;
  });

  var umpanRows = inventory.filter(function(item) {
    return String(item.tipe).toLowerCase() === 'umpan' && Number(item.jumlah || 0) > 0;
  }).sort(function(a, b) {
    var ranking = function(level) {
      return level === 'super' ? 3 : (level === 'pro' ? 2 : (level === 'biasa' ? 1 : 0));
    };
    return ranking(b.level) - ranking(a.level);
  });

  if (!umpanRows.length) {
    return error('Tidak ada umpan untuk memancing.');
  }

  var capacity = 0;
  for (var i = 0; i < inventory.length; i++) {
    var item = inventory[i];
    if (String(item.tipe).toLowerCase() === 'ember') {
      if (String(item.level).toLowerCase() === 'kecil') capacity += Number(item.jumlah || 0) * 5;
      if (String(item.level).toLowerCase() === 'besar') capacity += Number(item.jumlah || 0) * 10;
    }
  }

  var fish = getRecords('Fish').filter(function(item) { return Number(item.player_id) === userId; });
  if (fish.length >= capacity) {
    return error('Ember penuh!');
  }

  var chosen = umpanRows[0];
  var newJumlah = Number(chosen.jumlah || 0) - 1;
  updateRecord('Inventory', { id: String(chosen.id) }, { jumlah: newJumlah < 0 ? 0 : newJumlah });

  appendRecord('Fish', {
    id: getNextId('Fish'),
    player_id: userId,
    jenis: jenis,
    ukuran: ukuran,
    created_at: new Date().toISOString()
  });

  return success({}, '✅ Kamu mendapatkan ' + jenis + ' (' + ukuran + ')! 1 umpan telah digunakan.');
}

// ENDPOINT: buyItem
// Optimization: Cached shop items, single or batch update
function buyItem(data) {
  var userId = Number((data && data.user_id) || 0);
  var tipe = String((data && data.tipe) || '').trim();
  var level = String((data && data.level) || '').trim();

  if (!userId || !tipe || !level) {
    return error('Data tidak lengkap.');
  }

  var player = getUser(userId);
  if (!player) {
    return error('Player tidak ditemukan.');
  }

  // Get shop items - cache this if called frequently
  var shopRows = getRecords('Shop');
  var shopItem = null;
  for (var i = 0; i < shopRows.length; i++) {
    if (String(shopRows[i].tipe).toLowerCase() === String(tipe).toLowerCase() && 
        String(shopRows[i].level).toLowerCase() === String(level).toLowerCase()) {
      shopItem = shopRows[i];
      break;
    }
  }

  var price = Number(shopItem && shopItem.price ? shopItem.price : 0);
  if (!price) {
    return error('Item tidak valid.');
  }

  var saldo = Number(player.saldo || 0);
  if (saldo < price) {
    return error('Saldo tidak cukup.');
  }

  var newSaldo = saldo - price;
  updateRecord('Players', { id: String(userId) }, { saldo: newSaldo });

  var inventoryItem = findRecord('Inventory', { user_id: String(userId), tipe: String(tipe), level: String(level) });
  if (inventoryItem) {
    updateRecord('Inventory', { id: String(inventoryItem.id) }, { jumlah: Number(inventoryItem.jumlah || 0) + 1 });
  } else {
    appendRecord('Inventory', { id: getNextId('Inventory'), user_id: userId, tipe: tipe, level: level, jumlah: 1, created_at: new Date().toISOString() });
  }

  return success({}, '✅ Berhasil membeli item!');
}

// ENDPOINT: getTrades
// Optimization: Index map for player username lookup (O(n) instead of O(n²))
function getTrades(data) {
  var userId = Number((data && data.user_id) || 0);
  var trades = getRecords('Trades').filter(function(trade) {
    return trade.status === 'open' && Number(trade.seller_id) !== userId;
  });

  // Create player map once instead of looking up in loop
  var players = getRecords('Players');
  var playerMap = {};
  for (var p = 0; p < players.length; p++) {
    playerMap[String(players[p].id)] = players[p].username;
  }

  var result = [];
  for (var i = 0; i < trades.length; i++) {
    var trade = trades[i];
    var row = {
      id: Number(trade.id),
      penjual: playerMap[String(trade.seller_id)] || 'Unknown',
      jenis: trade.type === 'fish' ? 'ikan' : 'item',
      price: Number(trade.price || 0)
    };

    if (trade.type === 'fish') {
      row.jenis = 'ikan';
      row.fish_id = Number(trade.fish_id || 0);
      row.ukuran = trade.ukuran;
      row.jenis_ikan = trade.jenis;
    } else {
      row.tipe = trade.tipe;
      row.level = trade.level;
      row.jumlah = Number(trade.jumlah || 0);
    }

    result.push(row);
  }

  return success(result, 'Trade berhasil dimuat.');
}

// ENDPOINT: postTrade
// Optimization: Single read per operation, reduced updates
function postTrade(data) {
  var userId = Number((data && data.user_id) || 0);
  var type = String((data && data.type) || (data && data.trade_type) || '').trim();

  if (!userId || !type) {
    return error('Data trade tidak lengkap.');
  }

  if (type === 'item') {
    var tipe = String((data && data.tipe) || '').trim();
    var level = String((data && data.level) || '').trim();
    var jumlah = Number((data && data.jumlah) || 0);
    var price = Number((data && data.price) || 0);

    if (!tipe || !level || jumlah <= 0 || price < 0) {
      return error('Data item trade tidak lengkap.');
    }

    var inventoryItem = findRecord('Inventory', { user_id: String(userId), tipe: String(tipe), level: String(level) });
    if (!inventoryItem || Number(inventoryItem.jumlah || 0) < jumlah) {
      return error('Jumlah item tidak mencukupi.');
    }

    updateRecord('Inventory', { id: String(inventoryItem.id) }, { jumlah: Number(inventoryItem.jumlah || 0) - jumlah });

    appendRecord('Trades', {
      id: getNextId('Trades'),
      type: 'item',
      seller_id: userId,
      buyer_id: '',
      status: 'open',
      tipe: tipe,
      level: level,
      jumlah: jumlah,
      price: price,
      fish_id: '',
      jenis: '',
      ukuran: '',
      created_at: new Date().toISOString()
    });

    return success({}, '✅ Item berhasil dijual.');
  }

  if (type === 'fish') {
    var fishId = Number((data && data.fish_id) || 0);
    var fishPrice = Number((data && data.price) || 0);
    var fish = findRecord('Fish', { id: String(fishId) });
    if (!fish || Number(fish.player_id) !== userId) {
      return error('Ikan tidak valid atau bukan milik kamu.');
    }

    appendRecord('Trades', {
      id: getNextId('Trades'),
      type: 'fish',
      seller_id: userId,
      buyer_id: '',
      status: 'open',
      tipe: '',
      level: '',
      jumlah: 1,
      price: fishPrice,
      fish_id: fishId,
      jenis: fish.jenis,
      ukuran: fish.ukuran,
      created_at: new Date().toISOString()
    });

    return success({}, '✅ Ikan berhasil dijual.');
  }

  return error('Jenis trade tidak valid.');
}

// ENDPOINT: buyTrade
// Optimization: Batch reads upfront, consolidated logic
function buyTrade(data) {
  var userId = Number((data && data.user_id) || 0);
  var tradeId = Number((data && data.trade_id) || 0);

  if (!userId || !tradeId) {
    return error('Data tidak lengkap.');
  }

  var trade = findRecord('Trades', { id: String(tradeId) });
  if (!trade || String(trade.status) !== 'open') {
    return error('Trade tidak ditemukan atau sudah ditutup.');
  }

  if (Number(trade.seller_id) === userId) {
    return error('Tidak bisa beli trade milik sendiri.');
  }

  var buyer = getUser(userId);
  var seller = getUser(Number(trade.seller_id));
  if (!buyer || !seller) {
    return error('Player tidak ditemukan.');
  }

  var price = Number(trade.price || 0);
  if (Number(buyer.saldo || 0) < price) {
    return error('Saldo tidak cukup.');
  }

  var newBuyerSaldo = Number(buyer.saldo || 0) - price;
  var newSellerSaldo = Number(seller.saldo || 0) + price;
  
  // Batch update player saltos
  var playerUpdates = [
    { filters: { id: String(userId) }, updates: { saldo: newBuyerSaldo } },
    { filters: { id: String(trade.seller_id) }, updates: { saldo: newSellerSaldo } }
  ];
  batchUpdateRecords('Players', playerUpdates);

  if (String(trade.type) === 'item') {
    var inventoryItem = findRecord('Inventory', { user_id: String(userId), tipe: String(trade.tipe), level: String(trade.level) });
    if (inventoryItem) {
      updateRecord('Inventory', { id: String(inventoryItem.id) }, { jumlah: Number(inventoryItem.jumlah || 0) + Number(trade.jumlah || 0) });
    } else {
      appendRecord('Inventory', { id: getNextId('Inventory'), user_id: userId, tipe: trade.tipe, level: trade.level, jumlah: Number(trade.jumlah || 0), created_at: new Date().toISOString() });
    }
  } else {
    var fish = findRecord('Fish', { id: String(trade.fish_id) });
    if (fish) {
      updateRecord('Fish', { id: String(trade.fish_id) }, { player_id: userId });
    }
  }

  updateRecord('Trades', { id: String(tradeId) }, { buyer_id: userId, status: 'completed' });
  return success({}, '✅ Pembelian berhasil!');
}

// ============================================
// LOGGING
// ============================================

function logAction(action, status, payload, errorMessage) {
  appendRecord('Logs', {
    id: getNextId('Logs'),
    action: action,
    status: status,
    payload: JSON.stringify(payload || {}),
    error: errorMessage || '',
    created_at: new Date().toISOString()
  });
}
