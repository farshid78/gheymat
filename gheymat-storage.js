(function () {
    "use strict";
    function nowIso(){return new Date().toISOString();}
    function isIDB(){return typeof indexedDB!=="undefined" && indexedDB!==null;}
    function InMem(){this.s={};}
    InMem.prototype._g=function(n){if(!this.s[n])this.s[n]=new Map();return this.s[n];};
    InMem.prototype.get=function(n,k){return Promise.resolve(this._g(n).get(k)||null);};
    InMem.prototype.put=function(n,k,v){this._g(n).set(k,v);return Promise.resolve();};
    InMem.prototype.del=function(n,k){this._g(n).delete(k);return Promise.resolve();};
    InMem.prototype.allByIndex=function(store,index,value){return this.all(store).then(function(list){return (list||[]).filter(function(v){return v&&v[index]===value;});});};
    InMem.prototype.all=function(n){return Promise.resolve(Array.from(this._g(n).values()));};
    InMem.prototype.clear=function(n){this._g(n).clear();return Promise.resolve();};

    function IDB(name,ver,stores){this.name=name;this.ver=ver;this.stores=stores;this.db=null;}
    IDB.prototype.open=function(){var self=this;return new Promise(function(res,rej){var r=indexedDB.open(self.name,self.ver);r.onupgradeneeded=function(e){var db=e.target.result;self.stores.forEach(function(n){if(!db.objectStoreNames.contains(n)){var os=db.createObjectStore(n,{keyPath:"_k"});if(n==="prices")try{os.createIndex("productId","productId",{unique:false});}catch(err){}}});};r.onsuccess=function(e){self.db=e.target.result;res(self);};r.onerror=function(e){rej(e.target.error||new Error("indexeddb open failed"));};r.onblocked=function(){rej(new Error("indexeddb blocked by another tab"));};});};
    IDB.prototype.get=function(n,k){var self=this;return new Promise(function(res,rej){var tx=self.db.transaction(n,"readonly");var os=tx.objectStore(n);var r=os.get(k);r.onsuccess=function(){res(r.result?r.result.v:null);};r.onerror=function(){rej(r.error);};});};
    IDB.prototype.put=function(n,k,v){var self=this;return new Promise(function(res,rej){var tx=self.db.transaction(n,"readwrite");var os=tx.objectStore(n);var r=os.put({_k:k,v:v});r.onsuccess=function(){res();};r.onerror=function(){rej(r.error);};});};
    IDB.prototype.del=function(n,k){var self=this;return new Promise(function(res,rej){var tx=self.db.transaction(n,"readwrite");var os=tx.objectStore(n);var r=os.delete(k);r.onsuccess=function(){res();};r.onerror=function(){rej(r.error);};});};
    // IndexedDB stores records as {_k,v}. Callers expect the value, so unwrap here.
    function unwrapRecord(x){return (x&&typeof x==="object"&&x.v!==undefined&&x._k!==undefined)?x.v:x;}
    IDB.prototype.allByIndex=function(store,index,value){var self=this;return new Promise(function(res,rej){try{var tx=self.db.transaction(store,"readonly");var idx=tx.objectStore(store).index(index);var r=idx.getAll(value);r.onsuccess=function(){res((r.result||[]).map(unwrapRecord));};r.onerror=function(e){rej(e.target.error);};}catch(e){self.all(store).then(function(list){res((list||[]).filter(function(v){return v&&v[index]===value;}));}).catch(rej);}});};
    IDB.prototype.all=function(n){var self=this;return new Promise(function(res,rej){var tx=self.db.transaction(n,"readonly");var os=tx.objectStore(n);var r=os.getAll();r.onsuccess=function(){res((r.result||[]).map(function(x){return x.v;}));};r.onerror=function(){rej(r.error);};});};
    IDB.prototype.clear=function(n){var self=this;return new Promise(function(res,rej){var tx=self.db.transaction(n,"readwrite");var os=tx.objectStore(n);var r=os.clear();r.onsuccess=function(){res();};r.onerror=function(){rej(r.error);};});};

    function createStorage(){var stores=["products","prices","watchlist","alerts","sources","meta"];if(isIDB()){var s=new IDB("gheymat",4,stores);return s.open().then(function(){return s;}).catch(function(){try{window.__gheymat_storage_fallback=true;}catch(e){}return new InMem();});}return Promise.resolve(new InMem());}

    function D(){return (globalThis.Gheymat && globalThis.Gheymat.Domain) || {};}
    function toArr(x){return Array.isArray(x)?x:[];}
    function prodRepo(st){var dom=D();return {
      findById:function(id){return st.get("products",id).then(function(v){return v?dom.Product.fromJSON(v):null;});},
      findAll:function(){return st.all("products").then(function(list){return toArr(list).map(function(v){try{return dom.Product.fromJSON(v);}catch(e){return null;}}).filter(Boolean);});},
      save:function(product){var p=product instanceof (dom.Product||function(){})?product:dom.Product.fromJSON(product);var v=p.validate();if(!v.ok)throw new (dom.ValidationError||Error)(v.errors);if(!p.id)p.id="p_"+Math.random().toString(36).slice(2);p.updatedAt=nowIso();return st.put("products",p.id,p.toJSON()).then(function(){return dom.Product.fromJSON(p.toJSON());});},
      delete:function(id){return st.del("products",id);}
    };}
    function priceRepo(st){var dom=D();return {
      findByProduct:function(pid){var fn=st.allByIndex?st.allByIndex.bind(st):null;var p=fn?fn("prices","productId",pid):st.all("prices");return p.then(function(list){return toArr(list).map(function(v){return v&&v._k!==undefined&&v.v!==undefined?v.v:v;}).filter(function(v){return v&&v.productId===pid;}).map(function(v){try{return dom.Price.fromJSON(v);}catch(e){return null;}}).filter(Boolean);});},
      findAll:function(){return st.all("prices").then(function(list){return toArr(list).map(function(v){try{return dom.Price.fromJSON(v);}catch(e){return null;}}).filter(Boolean);});},
      save:function(price){var p=price instanceof (dom.Price||function(){})?price:dom.Price.fromJSON(price);var v=p.validate();if(!v.ok)throw new (dom.ValidationError||Error)(v.errors);if(!p.id)p.id="pr_"+Math.random().toString(36).slice(2);return st.put("prices",p.id,p.toJSON()).then(function(){return dom.Price.fromJSON(p.toJSON());});},
      update:function(price){return this.save(price);},
      delete:function(id){return st.del("prices",id);}
    };}
    function watchRepo(st){var dom=D();return {
      findAll:function(){return st.all("watchlist").then(function(list){return toArr(list).map(function(v){try{return dom.WatchlistItem.fromJSON(v);}catch(e){return null;}}).filter(Boolean);});},
      save:function(item){var it=item instanceof (dom.WatchlistItem||function(){})?item:dom.WatchlistItem.fromJSON(item);var v=it.validate();if(!v.ok)throw new (dom.ValidationError||Error)(v.errors);if(!it.id)it.id="w_"+Math.random().toString(36).slice(2);return st.put("watchlist",it.id,it.toJSON()).then(function(){return dom.WatchlistItem.fromJSON(it.toJSON());});},
      delete:function(id){return st.del("watchlist",id);}
    };}
    function alertRepo(st){var dom=D();return {
      findAll:function(){return st.all("alerts").then(function(list){return toArr(list).map(function(v){try{return dom.PriceAlert.fromJSON(v);}catch(e){return null;}}).filter(Boolean);});},
      save:function(alert){var a=alert instanceof (dom.PriceAlert||function(){})?alert:dom.PriceAlert.fromJSON(alert);var v=a.validate();if(!v.ok)throw new (dom.ValidationError||Error)(v.errors);if(!a.id)a.id="a_"+Math.random().toString(36).slice(2);return st.put("alerts",a.id,a.toJSON()).then(function(){return dom.PriceAlert.fromJSON(a.toJSON());});},
      delete:function(id){return st.del("alerts",id);},
      update:function(alert){return this.save(alert);}
    };}
    function sourceRepo(st){return {
      findAll:function(){return st.all("sources").then(function(list){return toArr(list);});},
      save:function(src){if(!src.id)src.id="src_"+Math.random().toString(36).slice(2);src.addedAt=src.addedAt||nowIso();return st.put("sources",src.id,src).then(function(){return src;});},
      delete:function(id){return st.del("sources",id);}
    };}
    function exportData(st){return Promise.all([st.all("products"),st.all("prices"),st.all("watchlist"),st.all("alerts"),st.all("sources")]).then(function(r){return JSON.stringify({version:1,exportedAt:nowIso(),products:r[0],prices:r[1],watchlist:r[2],alerts:r[3],sources:r[4]},null,2);});}
    function clearAll(st){return Promise.all(["products","prices","watchlist","alerts","sources","meta"].map(function(n){return st.clear(n).catch(function(){});}));}
    function downloadExport(st){return exportData(st).then(function(json){if(typeof document==="undefined")return json;var b=new Blob([json],{type:"application/json"});var u=URL.createObjectURL(b);var a=document.createElement("a");a.href=u;a.download="gheymat-backup.json";document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(u);return json;});}

    var StorageNS={createStorage:createStorage,InMemoryStorage:InMem,IndexedDbStorage:IDB,createProductRepository:prodRepo,createPriceRepository:priceRepo,createWatchlistRepository:watchRepo,createAlertRepository:alertRepo,createSourceRepository:sourceRepo,exportData:exportData,downloadExport:downloadExport,clearAll:clearAll};
    var root=(typeof globalThis!=="undefined")?globalThis:(typeof window!=="undefined"?window:this);
    root.Gheymat=root.Gheymat||{};
    root.Gheymat.Storage=StorageNS;
  })();
