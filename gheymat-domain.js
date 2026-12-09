(function () {
    "use strict";
    function nowIso(){return new Date().toISOString();}
    function norm(n){return String(n==null?"":n).trim().toLowerCase().replace(/\s+/g," ");}
    function VErr(e){this.name="ValidationError";this.message="Validation failed";this.errors=e||[];}
    VErr.prototype=Object.create(Error.prototype);
    function NErr(m){this.name="NotFoundError";this.message=m||"Not found";}
    NErr.prototype=Object.create(Error.prototype);
    function RErr(m){this.name="RepositoryError";this.message=m||"Repository error";}
    RErr.prototype=Object.create(Error.prototype);

    function makeModel(name, fields, validateFn) {
      function M(data){ data=data||{}; fields.forEach(function(f){ this[f]= (data[f]===undefined)? (f==="createdAt"?nowIso():null) : data[f]; }, this); if(!this.createdAt) this.createdAt=nowIso(); if(this.updatedAt===undefined||this.updatedAt===null) this.updatedAt=this.createdAt; }
      M.prototype.validate=function(){ var e=validateFn?validateFn(this):[]; return {ok:e.length===0,errors:e}; };
      M.prototype.toJSON=function(){ var o={}; fields.forEach(function(f){o[f]=this[f];},this); return o; };
      M.fromJSON=function(j){ return new M(j||{}); };
      M.prototype.toString=function(){return name;};
      return M;
    }

    var ProductIdentity = makeModel("ProductIdentity", ["id","canonicalName","brand","model","attributes","createdAt"], function(m){ var e=[]; if(!m.canonicalName) e.push("canonicalName required"); return e; });
    // override constructor normalization
    var _PI=ProductIdentity;
    ProductIdentity=function(data){ data=data||{}; _PI.call(this,data); this.canonicalName=norm(data.canonicalName||data.name||""); this.attributes=data.attributes||{}; };
    ProductIdentity.prototype=Object.create(_PI.prototype);
    ProductIdentity.prototype.constructor=ProductIdentity;
    ProductIdentity.fromJSON=_PI.fromJSON;

    var Product = makeModel("Product", ["id","identityId","name","brand","model","category","attributes","createdAt","updatedAt"], function(m){ var e=[]; if(!m.name||!String(m.name).trim()) e.push("name required"); return e; });

    var Seller = makeModel("Seller", ["id","name","url","rating","createdAt"], function(m){ var e=[]; if(!m.name||!String(m.name).trim()) e.push("name required"); if(m.rating!=null&&(isNaN(m.rating)||m.rating<0||m.rating>5)) e.push("rating 0..5"); return e; });

    var FX = { IRR: 1, IRT: 10, USD: 500000, EUR: 550000 };
    function toIRR(amount, currency) { currency = (currency || "IRR").toUpperCase(); var rate = FX[currency] || 1; return Number(amount) * rate; }
    var Price = makeModel("Price", ["id","productId","sellerId","amount","currency","amountIRR","observedAt","sourceId","isValid"], function(m){ var e=[]; if(!m.productId) e.push("productId required"); if(!m.sellerId) e.push("sellerId required"); if(isNaN(m.amount)||m.amount<0) e.push("amount>=0"); if(!m.currency) e.push("currency required"); return e; });
    // normalize amount/currency/isValid/amountIRR
    var _Pr=Price;
    Price=function(data){ data=data||{}; _Pr.call(this,data); this.amount=Number(data.amount); this.currency=data.currency||"IRR"; this.amountIRR=(data.amountIRR==null)?toIRR(this.amount,this.currency):Number(data.amountIRR); this.observedAt=data.observedAt||nowIso(); this.isValid=(data.isValid==null)?true:!!data.isValid; };
    Price.toIRR = toIRR;
    Price.prototype=Object.create(_Pr.prototype);
    Price.prototype.constructor=Price;
    Price.fromJSON=_Pr.fromJSON;

    var PriceHistory = function(data){ data=data||{}; this.productId=data.productId||null; this.entries=Array.isArray(data.entries)?data.entries.map(function(e){return e instanceof Price?e:Price.fromJSON(e);}) : []; };
    PriceHistory.prototype.add=function(price){ if(!(price instanceof Price)) price=Price.fromJSON(price); var v=price.validate(); if(!v.ok) throw new VErr(v.errors); this.entries.push(price); this.entries.sort(function(a,b){return String(a.observedAt).localeCompare(String(b.observedAt));}); };
    // Stats must compare one unit: amount is in the entry currency, amountIRR is normalized.
    function historyAmount(e){ return Number(e && e.amountIRR != null ? e.amountIRR : (e ? e.amount : NaN)); }
    PriceHistory.prototype.min=function(){ return this.entries.length?Math.min.apply(null,this.entries.map(historyAmount)):null; };
    PriceHistory.prototype.max=function(){ return this.entries.length?Math.max.apply(null,this.entries.map(historyAmount)):null; };
    PriceHistory.prototype.avg=function(){ if(!this.entries.length) return null; var s=this.entries.reduce(function(a,e){return a+historyAmount(e);},0); return s/this.entries.length; };
    PriceHistory.prototype.toJSON=function(){ return {productId:this.productId,entries:this.entries.map(function(e){return e.toJSON();})}; };
    PriceHistory.fromJSON=function(j){ return new PriceHistory(j||{}); };

    var SearchQuery = makeModel("SearchQuery", ["text","filters","sort"], function(){return [];});
    var _SQ=SearchQuery;
    SearchQuery=function(data){ data=data||{}; _SQ.call(this,data); this.text=data.text||""; this.filters=data.filters||{brand:null,minPrice:null,maxPrice:null,sellerId:null}; this.sort=data.sort||"price_asc"; };
    SearchQuery.prototype=Object.create(_SQ.prototype);
    SearchQuery.prototype.constructor=SearchQuery;
    SearchQuery.fromJSON=_SQ.fromJSON;

    var WatchlistItem = makeModel("WatchlistItem", ["id","productId","name","productName","amount","amountIRR","currency","sellerName","sellerId","sourceId","addedAt","targetPrice"], function(m){ var e=[]; if(!m.productId) e.push("productId required"); if(m.targetPrice!=null&&(isNaN(m.targetPrice)||m.targetPrice<0)) e.push("targetPrice>=0"); return e; });

    // type/triggered/sellerId/dropPercent must survive persistence: alerts are evaluated after reload.
    var PriceAlert = makeModel("PriceAlert", ["id","productId","sellerId","type","targetPrice","dropPercent","direction","enabled","triggered","createdAt","lastTriggeredAt"], function(m){ var e=[]; if(!m.productId) e.push("productId required"); if(isNaN(m.targetPrice)) e.push("targetPrice number"); if(m.direction!=="below"&&m.direction!=="above") e.push("direction below/above"); return e; });
    var _PA=PriceAlert;
    PriceAlert=function(data){ data=data||{}; _PA.call(this,data); this.targetPrice=Number(data.targetPrice); this.direction=data.direction==="above"?"above":"below"; this.type=data.type||(this.direction==="above"?"above":"target"); this.enabled=(data.enabled==null)?true:!!data.enabled; this.triggered=(data.triggered==null)?false:!!data.triggered; this.lastTriggeredAt=data.lastTriggeredAt||null; };
    PriceAlert.prototype=Object.create(_PA.prototype);
    PriceAlert.prototype.constructor=PriceAlert;
    PriceAlert.fromJSON=_PA.fromJSON;

    function notImpl(n){ throw new RErr(n+" not implemented"); }
    var ProductRepository={findById:function(id){notImpl("ProductRepository.findById");},findAll:function(){notImpl("ProductRepository.findAll");},save:function(p){notImpl("ProductRepository.save");},delete:function(id){notImpl("ProductRepository.delete");}};
    var PriceRepository={findByProduct:function(id){notImpl("PriceRepository.findByProduct");},save:function(p){notImpl("PriceRepository.save");}};
    var WatchlistRepository={findAll:function(){notImpl("WatchlistRepository.findAll");},save:function(i){notImpl("WatchlistRepository.save");},delete:function(id){notImpl("WatchlistRepository.delete");}};
    var AlertRepository={findAll:function(){notImpl("AlertRepository.findAll");},save:function(a){notImpl("AlertRepository.save");},delete:function(id){notImpl("AlertRepository.delete");}};

    function createInMemoryProductRepository(){ var store={}; return {findById:function(id){return store[id]?Product.fromJSON(store[id]):null;},findAll:function(){return Object.keys(store).map(function(k){return Product.fromJSON(store[k]);});},save:function(product){ if(!(product instanceof Product)) product=Product.fromJSON(product); var v=product.validate(); if(!v.ok) throw new VErr(v.errors); if(!product.id) product.id="p_"+Math.random().toString(36).slice(2); store[product.id]=product.toJSON(); return Product.fromJSON(store[product.id]); },delete:function(id){delete store[id];}}; }

    var Domain={norm:norm,ValidationError:VErr,NotFoundError:NErr,RepositoryError:RErr,ProductIdentity:ProductIdentity,Product:Product,Seller:Seller,Price:Price,PriceHistory:PriceHistory,SearchQuery:SearchQuery,WatchlistItem:WatchlistItem,PriceAlert:PriceAlert,ProductRepository:ProductRepository,PriceRepository:PriceRepository,WatchlistRepository:WatchlistRepository,AlertRepository:AlertRepository,createInMemoryProductRepository:createInMemoryProductRepository};

    var root=(typeof globalThis!=="undefined")?globalThis:(typeof window!=="undefined"?window:this);
    root.Gheymat=root.Gheymat||{};
    root.Gheymat.Domain=Domain;
  })();
