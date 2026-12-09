(function () {
    "use strict";

    function uuid() { return "a_" + Math.random().toString(36).slice(2) + Date.now().toString(36); }

    function createAlert(config) {
      config = config || {};
      var t = config.type || "target";
      var dir = (t === "above") ? "above" : "below";
      return {
        id: config.id || uuid(),
        productId: config.productId || null,
        sellerId: config.sellerId || null,
        type: t, // target | drop_percent | below | above
        direction: config.direction || dir,
        targetPrice: (typeof config.targetPrice === "number") ? config.targetPrice : null,
        dropPercent: (typeof config.dropPercent === "number") ? config.dropPercent : 10,
        enabled: config.enabled !== false,
        triggered: false,
        createdAt: new Date().toISOString()
      };
    }

    function evaluate(price, alert) {
      if (!alert || !alert.enabled) return false;
      if (alert.productId && price.productId && alert.productId !== price.productId) return false;
      if (alert.sellerId && price.sellerId && alert.sellerId !== price.sellerId) return false;
      var amount = Number(price.amountIRR != null ? price.amountIRR : price.amount);
      if (isNaN(amount)) return false;
      // Alerts saved before the type field existed fall back to a target alert.
      var type = alert.type || "target";
      switch (type) {
        case "target":
          if (alert.targetPrice == null) return false;
          return amount <= alert.targetPrice;
        case "below":
          if (alert.targetPrice == null) return false;
          return amount < alert.targetPrice;
        case "above":
          if (alert.targetPrice == null) return false;
          return amount > alert.targetPrice;
        case "drop_percent":
          // requires previous price; handled in evaluateAll with context
          return false;
        default:
          return false;
      }
    }

    function evaluateAll(prices, alerts, history) {
      history = history || {};
      var triggered = [];
      (alerts || []).forEach(function (alert) {
        if (!alert.enabled) return;
        var relevant = (prices || []).filter(function (p) {
          if (alert.productId && p.productId && alert.productId !== p.productId) return false;
          if (alert.sellerId && p.sellerId && alert.sellerId !== p.sellerId) return false;
          return true;
        });
        relevant.forEach(function (p) {
          var hit = false;
          if (alert.type === "drop_percent") {
            var prev = history[alert.productId];
            if (prev && prev > 0) {
              var drop = ((prev - (p.amountIRR != null ? p.amountIRR : p.amount)) / prev) * 100;
              hit = drop >= alert.dropPercent;
            }
          } else {
            hit = evaluate(p, alert);
          }
          if (hit) {
            alert.triggered = true;
            triggered.push({ alert: alert, price: p });
          }
        });
      });
      return triggered;
    }

    // Watchlist
    function Watchlist() { this.items = []; }
    Watchlist.prototype.add = function (item) {
      if (!this.items.some(function (x) { return x.productId === item.productId; })) {
        this.items.push(Object.assign({}, item, { addedAt: new Date().toISOString() }));
      }
      return this.items;
    };
    Watchlist.prototype.remove = function (productId) {
      this.items = this.items.filter(function (x) { return x.productId !== productId; });
      return this.items;
    };
    Watchlist.prototype.list = function () { return this.items.slice(); };
    Watchlist.prototype.has = function (productId) { return this.items.some(function (x) { return x.productId === productId; }); };

    // Notification queue
    var queue = [];
    function notify(title, body) {
      var n = { title: title, body: body, at: new Date().toISOString(), read: false };
      queue.push(n);
      // Browser notification if available
      try {
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          new Notification(title, { body: body });
        }
      } catch (e) {}
      return n;
    }
    function getQueue() { return queue.slice(); }
    function clearQueue() { queue = []; }

    function requestPermission() {
      if (typeof Notification === "undefined") return Promise.resolve("unsupported");
      if (Notification.permission === "granted") return Promise.resolve("granted");
      if (Notification.permission === "denied") return Promise.resolve("denied");
      return Notification.requestPermission();
    }

    var AlertsNS = {
      createAlert: createAlert,
      evaluate: evaluate,
      evaluateAll: evaluateAll,
      Watchlist: Watchlist,
      notify: notify,
      getQueue: getQueue,
      clearQueue: clearQueue,
      requestPermission: requestPermission
    };
    var root = (typeof globalThis !== "undefined") ? globalThis : (typeof window !== "undefined" ? window : this);
    root.Gheymat = root.Gheymat || {};
    root.Gheymat.Alerts = AlertsNS;
  })();
