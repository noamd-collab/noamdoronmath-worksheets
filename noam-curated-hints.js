(function(root,factory){
  "use strict";
  var api=factory(root);
  if(typeof module==="object"&&module.exports){module.exports=api;}
  if(root){root.NoamCuratedHints=api;}
})(typeof globalThis!=="undefined"?globalThis:this,function(root){
  "use strict";
  // Public, RLS-filtered approved text. No model, student work or credentials
  // beyond the site's publishable key are involved in this catalog read.
  var TABLE="noam_ramzi_hints",TIMEOUT_MS=4000,MAX_HINT=600;
  var EDITION_TABLE="noam_worksheet_edition_hints",SHA=/^[a-f0-9]{64}$(?![\s\S])/;
  var EDITION=/^[a-z0-9][a-z0-9-]{0,63}$(?![\s\S])/,IDENTITY=/^(?=.{1,128}$(?![\s\S]))[A-Za-z0-9][A-Za-z0-9_-]*(?:\.[A-Za-z0-9][A-Za-z0-9_-]*)*$(?![\s\S])/;
  var loaded=Object.create(null);
  // Retry only a public GET which actually received 429. No question,
  // history, credentials, POST or model operation enters this path.
  var cachePrefix="ramzi-public-v1:", cacheAge=15*60*1000;
  var resumeAt=Object.create(null);
  function retryMs(response){
    var header=response.headers&&response.headers.get&&response.headers.get("Retry-After");
    if(!header)return 0;
    var ms=/^\d+$/.test(header)?Number(header)*1000:Date.parse(header)-Date.now();
    return Number.isFinite(ms)?Math.max(0,ms):0;
  }
  function rateError(ms){
    var error=new Error("HINT_READ_RATE_LIMIT");
    error.status=429;error.retryAfterMs=ms;
    return error;
  }
  function requireCurrent(current){
    if(current&&!current())throw new Error("HINT_READ_SUPERSEDED");
  }
  function remainingWait(key){return Math.max(0,(resumeAt[key]||0)-Date.now());}
  async function retryHintGet(request,onWait,options){
    var opts=options||{},key=opts.key,waited=0;
    var delays=[1000,4000,13000,42000];
    for(var n=0;;n++){
      requireCurrent(opts.current);
      var remaining=key?remainingWait(key):0;
      var response=remaining?null:await request();
      requireCurrent(opts.current);
      if(response&&response.status!==429)return response;
      if(!remaining&&!response)throw new Error("HINT_READ_UNAVAILABLE");
      var minimum=remaining||retryMs(response);
      if(key&&minimum)resumeAt[key]=Date.now()+minimum;
      if(opts.cached){
        var cached=await opts.cached();
        requireCurrent(opts.current);
        if(cached!=null)return {ok:true,fromHintCache:true,value:cached};
      }
      if(n>=delays.length)throw rateError(minimum);
      // Spread a class over several seconds, including after Retry-After.
      var delay=Math.max(minimum,delays[n])+Math.floor(Math.random()*[1200,3000,4500,8000][n]);
      if(waited+delay>80000)throw rateError(minimum);
      waited+=delay;
      if(onWait)onWait(delay);
      await new Promise(function(resolve){setTimeout(resolve,delay);});
      if(onWait)onWait(0);
    }
  }
  function dropCache(key){
    try{root.sessionStorage.removeItem(cachePrefix+key);}catch(_){}
  }
  function saveCache(key,value){
    try{
      var store=root.sessionStorage,old=[];
      if(!store)return;
      for(var i=0;i<store.length;i++){
        var name=store.key(i);
        if(!name||name.indexOf(cachePrefix)!==0||name===cachePrefix+key)continue;
        var stamp=Number((store.getItem(name)||"").split("\n",1)[0]);
        old.push({name:name,time:stamp||0});
      }
      old.sort(function(a,b){return b.time-a.time;});
      old.forEach(function(item,n){if(n>=9||Date.now()-item.time>=cacheAge)store.removeItem(item.name);});
      store.setItem(cachePrefix+key,Date.now()+"\n"+JSON.stringify(value));
    }catch(_){/* Storage is optional on a shared or private device. */}
  }
  async function readHintJson(key,request,validate,onWait,canCache,options){
    var opts=options||{};
    async function approved(value,raw){
      return value!=null&&(!canCache||await canCache(value,raw));
    }
    async function recover(){
      try{
        var saved=root.sessionStorage.getItem(cachePrefix+key);
        if(!saved)return null;
        var stop=saved.indexOf("\n"),elapsed=Date.now()-Number(saved.slice(0,stop));
        if(stop>0&&elapsed>=0&&elapsed<cacheAge){
          var raw=JSON.parse(saved.slice(stop+1)),value=await validate(raw);
          if(await approved(value,raw))return value;
        }
      }catch(_){}
      dropCache(key);
      return null;
    }
    var response=await retryHintGet(request,onWait,{
      current:opts.current,key:key,cached:key?recover:null
    });
    if(response.fromHintCache)return response.value;
    requireCurrent(opts.current);
    if(!response.ok){
      if(key&&response.status>=400&&response.status<500)dropCache(key);
      var error=new Error("HINT_READ_HTTP");error.status=response.status;throw error;
    }
    // A fresh authoritative response replaces the old record even on a
    // missing, malformed or revoked result. Never fall back on validation failure.
    if(key)dropCache(key);
    var raw=await response.json(),value=await validate(raw);
    requireCurrent(opts.current);
    if(key&&await approved(value,raw)){
      requireCurrent(opts.current);
      saveCache(key,raw);
    }
    return value;
  }
  // Release-specific SHA-256 commitments for the active full readers only.
  // Each pair binds the serialized index, then the sorted public hint triples.
  var fullProofs={
    "00de21b0dd8e4c24bcc91b6a703a3be4":["844f626f4a8adc07324d59d85dea93bba431b35656e140e50871b19a170d1fe6","a29a9c548b215bfd5f415e61abeab4a1338b16b1a109717dcfa61089caac928e"],
    "02768a8216e04f3cb2ef06e168d2fb3d":["3971722992d8b88f64e9dd5b63d265261b4ad00ecfe5deb21e4dfa3b0ff6e2b6","ff6198a071993ae4ae709540fec018c4e7a971cfd961a6e5489882ff5f7141fa"],
    "04786c9d5ed04b30a67480e192b4706f":["8abe90f9b0b228658eadb4280788aca52cc65df09b2b341fc842e2136088258b","7df4b693ea31ad082a0189eb636c353e2a2f126567af80b47101079f31460a53"],
    "05f5738c957d49109e8941a6c107b6c1":["0c4e81f4a94de779651cf30acb4d35fc0a528bf45e04bcacd37dfb7b2102218c","ef6707690511f2c5eed30a029394f06ab11cbfba42043ea884c5022955bf30a3"],
    "08df4e0b868841d99006035c69da9577":["76eda0bc0f07029a03b605b4873acb2dd3472a2d9f47ca8e1fd3bb951f01dbb6","70f2417016c7587c8f0540a363f11c4fec231881c66ae03617e7b92aa1baf3d5"],
    "0b462c30ee8844c5b4d131c84ba73b4d":["a1801d385e67d52c3f1fe53626c9fdce13313bd01555b07157c746a6937b50bd","439fa4030c77f05fb2200dcb9788ba78e843ce110140ca49c4e38765d314e218"],
    "0fe476657595498194b93cdc46e39e5f":["134d2dd2b465017d7f663d5e065318bb3f8327923046d62e077e1f45bb0a5444","93ecad003000dee27c6919bf54221918702cadd719199ee0174efb88b4796496"],
    "152537d8312b4902a23b53d68e21004a":["ab1bc02b1409ffb1d6966efac1649e91cd39178cf187beca8620653784dc2720","f2a33a61b0331c9ca07e7ccd1442e834239a4fd726256714344d19b1c63ab9fc"],
    "17d11119121447229e07c86da98ef6c5":["bbae70a8a12e5b0b57ed69596446a801042b3d05b8ab207b133288ee0b9146a1","6038936ef29e2562fe8208aeeae96eb1d35bcb526a3127277421cfac02d73fbd"],
    "1bbc10333cf74e6fa251ed34575e6320":["d76fc957d70c1ee754d0fecc122f7ddf7733bf595df766e5bfed0fa3fc9d63a2","bd053c539e8e1df375397e1d5db67159c04ac4fdbf5486a095ec99cba33963a4"],
    "1cc31e126fe547d79d900ca9cc2cfe3a":["0eec17ca0bb2703b9d485008d8966c93a4b78cbd430a332e8fa1d692204907f7","6d6dd84d78023388158659fe81af1fd4e3ba0df50656837f807bbe2149535fc4"],
    "23fff0c52ad54c9abebd49c036a5cb16":["34b93a4b188ae18c88efd86f78ac82696ba9f76845207efb11ead579eb29f58e","d69f2a796420ae36d400e09bae66699a1bff3008ece890ea5287e59dcc80ab08"],
    "2560b554a1184197be749aef6655bb1e":["f3cbb1116471fd0e8316169b2649b291451124b5078b9f65463c9f6e3794bdf6","62c786d515e2a006abc3ad626c630ac99a085834d30bf3bc55344627f1b11727"],
    "26c3fb6b6b834a4b83a00a1f3efcbba5":["666264e4a8cdc12f033f2560323bf6eee46e9661c798566b6128624c18c0add5","5b0edd330258da4758b5c2990ac40dd447fa72b304515c84272928c8128a5bd7"],
    "2d4ba0fc410d4aadb67c9a2caa548b02":["f5f673ad95b5308667b3badd954517ad96888bb84b05debc91bff8bf2d441ebc","0d2eb2fd28009b9b63ac2c3fadd03f6288671cec97bf8e06da6347f10b7b6bb7"],
    "3329215ba8e24999b3522228011baae2":["28f0ffd8757152517c40b2673d81bb531721dda696b820a1a87a528c96e9196a","3014608305094b603918a826ce555790d322d5ab92842b92949ca4bd7905e79f"],
    "3f9546987fea4b9aa4294249ea017278":["5790bdf4f3578f849bcbe7bd1e616dc3e04bb98b7ce25dcda79f4ad4e25a2610","83daad72804da38871906a903c5ebd23f7d469a4bb440a828e844c5fc0d3d49a"],
    "3fce9fe16ea24b419abc6e25b987e066":["12f54a2343b27a4f4c1732f353c3d63618e0a685717afc82cd325381c1bbc24a","e25e4941e1df332286210bdfa5f1e77387838c5a8f7715327d2ed1a28a103f60"],
    "40a31c3a95dc42ccb6e5bee798964482":["c15a7f4e11587a93109b7df1989fdf80ae4f9e69fd3d26d6b208e2bcd1c0b748","c50c37dec238d3521fc472d5534cf82fba0d2f3e76a7d7f9d7b05a73b8b90e5a"],
    "46f9202e918441928447db3c441f3d3f":["0b942884bb3bab3b7d1dc56ad9d080c6aa55ca1c6040b551d837231dcedf3c83","4a9334415fbcb843375d03d96d97b41d715392c81c02be88065cd944fac834d8"],
    "4a20f98d630b4c478a0876dd52b9ed40":["d78e72d5958f4c7886d20d00518a421ceecc18012621643488b1c5f2ce8724cf","261e8348637b220d85c2b4b2a84b2acd5aee07cbd86be24d295ba9fada276e26"],
    "54ed203698a141cda131ccf08f274a2c":["2d4f69eef05708341e3415ac646ee658516527d57f277dcc5ad8ca682775dcf5","8c0594cf8a5c0580123c60d823594641662b1989bf5807792b3d63b04a48837d"],
    "5d08961c3e254034ae218fb538d92efd":["f069c5b5c60a5216a31db184a886b740d074c39574e12f1b21bedf3e239f3b9b","796f2d1b22f77d06e872fef8125fdfe0206993c33c0de08a77a25105e33cbde1"],
    "6322003fe1264207a32e58f7ea094125":["831b56d153d864c0b33fdffff65cbee52a3cf53cf561d5f0f2d5e6b3656396c5","1a5553cd0ee04aff01f1f297b918d7865327044db9c938a64d87ce01ae8309f0"],
    "650ad39b6ea141b4b5c19e377c6e8544":["e4041ecd03f481a1e64afed2a381b6af34b21e504fe1c8fa0ac2be640f61724d","52ae3a73b880e2e4d4856f81b721ffdaa0ab0199ab18ae69054b90a763c7abe2"],
    "659db2eb8dab43aaae976e9a669d503b":["6c0157dc689fbcda9f7811c037551ef061f249863a34d789f1a8d966661a9edb","d0492dac0c3953988128cd10e9721494d58597b578194b4e8cdd5365865a79f6"],
    "6cdddaac6d8c472580f2be5b4bdd0323":["058568b19be9b3e53542892e77dd7a4e54845909b991f9d01ad8c5a5be4e1e06","9166eecb1d0eb3806667954d77e3af2bac4f919c103034bc0b73e4992468f793"],
    "6e2117181a8e43cfb8a8d5afaad21ab5":["79cc010c31e344a074b24f38f73ad4b0ac6a70c8864d78e9d48382f27679c948","14c6f709f6e28e64f2de4ae31387acfa8ab30faaf2477eab0e2aa770993b1a54"],
    "6f8b8cb06307457d8441232220d39e82":["ccccbb4063a4d278d2bfd989afbaf8dfb5956236618cfcb8a8dada3980f2b5ca","6a9e8a4ec84747762539c53e8640b32eb1534f2e72379e32214d95b3e5494edf"],
    "70b137d10a3241178ca02d6c9f369742":["2ca237ef9191bb1f6258dc09a649bdf59ac09c5a7d9bbb78ae7a317cbfbc14c0","184d8bf78c634f47d076fa1b7e03d4de2145523f07cdd9309c7413f7af0abb9f"],
    "7480f758805b4ae9aea2cc4bcc57100a":["88ce568497b8ce0f1b3c5b27f1ae9732e4eea8fc6a9a37f7cadbc2d2194991e1","339faf88f5843c314d39fb52721ca4f2414300744c68fe4aacee8825a524d3df"],
    "75d689c5b5a349e694c2e4f63978daac":["457af182b9f8b22d34c26732838c7e62221e5bcbc55fc7657a45857f74b4a14c","7944f5fb60f499c562a9dcb78839ec67641340005ffcb06a06188e0db0a02202"],
    "763682ee83fd45fb97d463ad89dfebcc":["828e22f376d2d2ff575ebee52186a09b3895c6f3ae043abe738eda6ec0fe3849","e48a64a231e6a59bd08c58ca9f5faf3d81e442573728cb2e299bbdf1254f4480"],
    "7ce52cd98765448d8698554323eb8376":["7589bd460f642c675453480e1483bc95eeb027718a4cc34dd3edf40eb4b830de","4eb0630580dc08f9ab7f08f4fba625c0420be6303e608f7e235b06bc3d3fc018"],
    "7ed50f3d7f8145acad25939beaabc293":["ab1161c66ad08a6d57503a53dd413ed88b5790b725a6440ad9fd6eca8e95efb3","81599c53e34b3c99b343f59816e0e97092df9baa52cdf283b37086f3524b5853"],
    "8dac449d76c840a18a8bb6bf9b3679ab":["0fdfa82bde79a30864bf33e487bb5e8df059b177db7d5d565a44bc7c7391f373","128b9dd64b4fdec86c998cd3a3f9f9af8c3d5d78254fc3c35b528898ffa4f2c9"],
    "8e8ecb6ff6cb4033bc442cd891a17515":["7d08c8e428aa6251554e1cde1094c05b706caffb752540f50bd60ce113f9b252","cc4d5efb8d1568000bfeb00af7d579cc5b9f060098ad3533b2c48a51ee18db80"],
    "908c1f5a2ce5426d88fc03a67e6d4e29":["f4f20af5d513ff51efadaa77df4c7e86ed4c5d7c9168d3d52876fac980c5a5f7","4ee9827cc00ca9039b62df4207e68a74d5102e9e7ea13bc9acd9188ba6ee4057"],
    "941793a9b6614849bd5b7465c894ba87":["20cee570c10ca4597e9f47bf7e9e4e7a03dc03987757141327e3dbe22379dde8","31cf568d7555de6559e30d0ebb58837c095d21878ef08ccce6430172b5f656f6"],
    "9764420460f84628acbffb2ea2ee53a5":["f29c8113bb13e4beba6724d34b0577c70eebbc183c91502f0962954b9eda82c3","f5a61e8618fb26542cdf15e2c1c810bf1aac4a9dc06a10e0a207291701647c74"],
    "98de3d9eed564ebdaea91266b3b84cca":["6b1f660ec8f8a4fc42b6f9991ac2d02990ac63840d689b529fc93c395af2be6b","dbbbfdda9971e00427e403847866229c534c472cbd5fbf9413f26477b0cf1c2a"],
    "9bcde832879d4dd785b2ad8b94d62ac9":["6306323288817b0272e78e91eb5108c2d47ba0651e0059b40f3a2b4313447072","05f96c1e0a0690b148f25571fe1292753ff888c04d8c0f57d99e8d9c2061fcf5"],
    "a6012afd8d2f4766a2b664163e468280":["39513f6136af860ebcbe89f61434165f8b747718ea85c7ab644d5dbe87121247","037b842b11b4845bd759a9175b21e968a12be465dfdae89c974052f70f690dd5"],
    "a6a84c2e19124d8eb16e0c4dc8eb01d4":["9d7a6ffc85ed3a5c29c0b25a76c2e381f9fa35b51ea5b9d2ea758648f43c5213","7918db17ec4b01cd80535b9b3e37eabb5373bc9d0484b419f67d8469d0886752"],
    "ae405a96035b40188cafa046d2796cb5":["618ca21ccb3027f81b3c70b543ac2e69cb5cfed541ee4062058566160b6a9e12","b53d5f3ad50c49b590a20fd791dc82c2d5a918ab7db8b51a2f66fc19a7141313"],
    "b1e2fc9246c24ab5a2893fb47edab594":["b061f1485f0a068d17a243e10e2d574456fe16bd876bdc273cd2e480d06e6251","72ce8bc41746dd8d7e97be03c2cd9f576e4fc0a4a42ca7fd228d0a89c21c28e9"],
    "b376976911234b758027329c9ea05cbf":["3a7e401fbee13e655c68f2c18ca16cabbae73f91edd31b726673c419eeb32aab","194e5e58890fed2ac48e092f97aab601ce698f3119d90c0b43d9c006dedb76f3"],
    "b6a76fb3eccd477b9788958efefbded2":["28949327fa0d4e122c9f0e45e15d03277734d29b0cdcf8faecfd2c6ea9185d68","0c6fb1b4df8f3297881de64d56073557b05a99b00a28145d5524c1fb6a34ec33"],
    "bf58cc24b85643c798c77049ebf619b8":["0d760ef8cd4335e09653d0284bf8779e6a9e714ee9e73cae524cf8e06061c187","f2c0be186fc5efe7fc4ba9c3cb415efaa061316670de665a11bd924124adcb15"],
    "bf67b5305ff84bb7821cf1385c950911":["a401ec4dfe48300bb361602cd937df5a25beea0ac75a97771adbcfa9beeebd93","cda72c8899e3bfb336ea7ca2aba9a7a662c92797d22a83ae64918537b2d71d87"],
    "c6360174b8264607aaa768f9f029262a":["acd3e3034cc3493be2771a33dba3e3cb63bcbaceb2d28799474300ce10a3231c","8cec2e1a901b1d57c6e258cfd65bc60e7887199e8a6460452d9fe0f1ac152ecf"],
    "c915f782c63d4e10ab1e38589ca0b199":["3f7dfecccedf458bb5208319a02da160b420f3ed027053fec27c99bc055b722f","d0f520bb7513ee598a5caae6b0547ef835512d06973a27f8d38d5319cec0a0f2"],
    "ce0b362ddf06467f8d4212a9ffc79cb0":["79cc3e35c8de8d07d1662a26ef7744033719427dbba725117bfe504e7f15dbb3","4f8867166589e5e83335cf4f5762dcbfa23de6b87f5ccc21077477b7582a227c"],
    "d1af58a5e73745faba0aba254b4e2c6c":["1cfa0661fd9256ac634f337ceee2249dafe66f8cf61b5bd6be0e131d72f28aba","ff9d7fabbc68c27fa3b0d9029a46dcfa7511d93a7599cdd7e4f790f1d95bec1b"],
    "d71017280a0a4961bbe47cdc90b28799":["6f0058547ad71d1a89944b4a0ce77be0d07e10fb1a12600e67e1b8c09f31998d","765ed36282930fecef6dc74acd73e5941b92d996f0a21e564244fe2059780545"],
    "d78a4f9509dd4f61b6910f6ed05f8a49":["90f22bebfd4d42403ec1753123f6c22ed4704c5829e0be392d3a232f73322cea","050a85fd597891eef9622784d29d5f3c19ff1e9ec616bd43378474c8b16dbe0e"],
    "df74b8a1382c4bc3952f3c8a3d6bfa43":["4e05953eb48743ea8c85c7bc9cc3df4e2a8c3f15d6b1df411572fe34c5694757","d5b356c8768949b9000ee725bee93d3bdf7c5d2f8df0d2af61685f26df38743b"],
    "e957f5b06d514375a1fc32c468a250a1":["c7c44efa51cea1ff4909ec152ffb4a432e470f73c6b4d4d3806841aacc3b2bdb","f89e717e6388d4f93607a51d3badbd26ceac60b2d84d7c034ac10da11bd09868"],
    "f2d78978ee4b4674868c14eca5f8e535":["711fbf5225690da99cbfb5e4cbc17489bef2d2608480f6d2be66c562133ff8e1","80daa7067d781a71a6156981fc3d3eb6b02a92e59fbef6d64917016055028bfb"],
    "fa4d110e7808468491c54abb6af38be2":["366d818a810698518fa6ee83a943fc2f07abc5d4df7a152c713ebf6e51149a9e","750c88f3e844998a3e997b5d67614fb0c2c383329ceeda899b7bae3c60d4fbd1"]
  };
  function staticManifestPath(pdf){
    if(!Object.prototype.hasOwnProperty.call(fullProofs,pdf))return null;
    return "/_astro/ramzi-data/manifest-"+fullProofs[pdf][0]+".txt";
  }
  function readManifest(pdf,request,onWait,current){
    var proof=fullProofs[pdf],key="map:"+pdf;
    return readHintJson(proof?key:null,request,function(m){return m;},onWait,async function(m){
      return m&&m.pdfHash===pdf&&root.crypto&&root.crypto.subtle&&
        await digest(new TextEncoder().encode(JSON.stringify(m)))===proof[0];
    },{current:current});
  }
  function config(value){
    var cfg=value||(root&&root.NOAM_LEARNING_CONFIG);
    return cfg&&typeof cfg.url==="string"&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url)&&
      typeof cfg.key==="string"&&cfg.key?cfg:null;
  }
  function editionManifest(manifest){
    return !!manifest&&(Object.prototype.hasOwnProperty.call(manifest,"editionId")||
      manifest.geometryContract==="measured-v1"||Object.prototype.hasOwnProperty.call(manifest,"canonicalSourceSha256"));
  }
  function editionScope(manifest){
    if(!manifest||!EDITION.test(manifest.editionId||"")||manifest.editionId==="legacy"||
      manifest.geometryContract!=="measured-v1"||manifest.publishable!==true||manifest.reviewRequired!==false||
      manifest.syntheticTestFixture===true||!/^(?:G[1-9]-T[0-9]{2}|G[7-9]-T[1-9][0-9]{2})$(?![\s\S])/.test(manifest.prefix||"")||
      !/^(?:[ABE]|E2)$/.test(manifest.levelCode||"")||!/^[a-f0-9]{32}$/.test(manifest.pdfHash||"")||
      !SHA.test(manifest.sourceSha256||"")||!SHA.test(manifest.canonicalSourceSha256||"")||
      !Array.isArray(manifest.exercises)||!manifest.exercises.length){return null;}
    var known=Object.create(null),items=Object.create(null),questionHashes=Object.create(null),rows=[],invalid=false;
    var worksheet=manifest.prefix+"-"+manifest.levelCode;
    manifest.exercises.forEach(function(ex){
      if(!ex||!new RegExp("^"+worksheet+"-Q\\d{2}[\\u05d0-\\u05ea]?$").test(ex.id||"")||known[ex.id]||
        !IDENTITY.test(ex.canonicalItemId||"")||items[ex.canonicalItemId]||!IDENTITY.test(ex.canonicalQuestionId||"")||
        !SHA.test(ex.canonicalQuestionSha256||"")||!SHA.test(ex.sourceExerciseSha256||"")||
        typeof ex.text!=="string"||!ex.text.trim()||!Number.isSafeInteger(ex.q)||ex.q<1||ex.q>99||
        typeof ex.part!=="string"||!/^([\u05d0-\u05ea])?$/.test(ex.part)||
        ex.id!==worksheet+"-Q"+String(ex.q).padStart(2,"0")+ex.part){invalid=true;return;}
      if(questionHashes[ex.canonicalQuestionId]&&questionHashes[ex.canonicalQuestionId]!==ex.canonicalQuestionSha256){invalid=true;return;}
      questionHashes[ex.canonicalQuestionId]=ex.canonicalQuestionSha256;items[ex.canonicalItemId]=true;known[ex.id]={canonicalItemId:ex.canonicalItemId,canonicalQuestionSha256:ex.canonicalQuestionSha256,sourceExerciseSha256:ex.sourceExerciseSha256,text:ex.text};
      rows.push([ex.id,ex.canonicalQuestionId,ex.canonicalItemId,ex.canonicalQuestionSha256,ex.sourceExerciseSha256,ex.text]);
    });
    if(invalid){return null;}
    var binding=JSON.stringify([manifest.editionId,manifest.pdfHash,manifest.sourceSha256,manifest.canonicalSourceSha256]);
    return {edition:manifest.editionId,worksheet:worksheet,pdf:manifest.pdfHash,pdfSha:manifest.sourceSha256,
      canonical:manifest.canonicalSourceSha256,known:known,binding:binding,key:binding+":"+JSON.stringify(rows)};
  }
  function digest(bytes){
    if(!root||!root.crypto||!root.crypto.subtle){return Promise.reject(new Error("EDITION_SHA_UNAVAILABLE"));}
    return Promise.resolve().then(function(){return root.crypto.subtle.digest("SHA-256",bytes);}).then(function(result){
      return Array.from(new Uint8Array(result)).map(function(n){return n.toString(16).padStart(2,"0");}).join("");
    });
  }
  function verifyTaskText(source){
    if(!source.edition){return Promise.resolve();}
    return Promise.all(Object.keys(source.known).map(function(id){
      var ex=source.known[id],text=ex.text.replace(/\r/g,"").replace(/[ \t]+/g," ").trim().normalize("NFC");
      return digest(new TextEncoder().encode(text)).then(function(sha){
        if(sha!==ex.sourceExerciseSha256){throw new Error("EDITION_TASK_SHA");}
      });
    }));
  }
  // Called before the viewer enables the manifest. Bytes come from its existing
  // PDF.js document, not a second request or an unverified manifest flag.
  function validateViewerBinding(manifest,context,pdfBytes){
    var ctx=context||{};
    if(!editionManifest(manifest)&&!ctx.editionId){return Promise.resolve(true);}
    var source=editionScope(manifest);
    var prefixGrade=source?Number(manifest.prefix.slice(1,2)):null;
    if(!source||!Number.isInteger(ctx.gradeNumber)||ctx.gradeNumber!==prefixGrade||
      (Object.prototype.hasOwnProperty.call(manifest,"grade")&&manifest.grade!==prefixGrade)||
      ctx.editionId!==source.edition||ctx.pdfHash!==source.pdf||ctx.prefix!==manifest.prefix||
      ctx.levelCode!==manifest.levelCode){return Promise.resolve(false);}
    return Promise.all([digest(pdfBytes),verifyTaskText(source)]).then(function(results){return results[0]===source.pdfSha;}).catch(function(){return false;});
  }
  // The reviewed scale revision clarifies Q1(d) without changing its task or hints.
  function reviewedPriorSource(worksheet,level,pdf,native){
    if(worksheet!=="G8-T25-E"||level!=="E"||pdf!=="6009d89d81484f1aac92da7febec2905"||
        native!=="83ca4c8ec60b3199679a623e0c13b51dbe0d9db72f3e01761856bb1f89987c02"){return null;}
    return {pdf:"e7b11e96954b4935951214f8a9035814",native:"606809a15c8056d81bd2f94cd4ab0008f24e780932c40f14927ef6eebbab8bec"};
  }
  function scope(manifest){
    // Any canonical/edition signal selects the strict branch, even if malformed.
    // A broken new manifest must never become a legacy hint query.
    if(editionManifest(manifest)){return editionScope(manifest);}
    if(!manifest||!/^G[1-9]-T\d{2}$/.test(manifest.prefix)||!/^(?:[ABE]|E2)$/.test(manifest.levelCode)||
        !/^[a-f0-9]{32}$/.test(manifest.pdfHash)||!Array.isArray(manifest.exercises)){return null;}
    var native=manifest.nativeExportSha256||"";
    if(native&&!/^[a-f0-9]{64}$/.test(native)){return null;}
    var worksheet=manifest.prefix+"-"+manifest.levelCode,known=Object.create(null);
    manifest.exercises.forEach(function(exercise){
      var id=exercise&&exercise.id;
      if(typeof id==="string"&&new RegExp("^"+manifest.prefix+"-(?:[ABE]|E2)-Q\\d{2}[\\u05d0-\\u05ea]?$").test(id)){known[id]=true;}
    });
    var ids=Object.keys(known),levels=ids.map(function(id){return id.split("-Q")[0];});
    // Some single-level PDFs retain A exercise IDs in a B/E viewer. They must
    // still have exactly one worksheet identity and the same source prefix.
    if(!ids.length||levels.some(function(value){return value!==levels[0];})){return null;}
    // E2 is a separate worksheet, never an alias of the ordinary E level.
    if((manifest.levelCode==="E2")!==(levels[0]===manifest.prefix+"-E2")){return null;}
    worksheet=levels[0];
    var binding=manifest.pdfHash+":"+native;
    // questionPagesIdenticalTo names earlier PDFs of this sheet whose question
    // pages were verified identical; the new PDF only appends the final-answers
    // pages. Hints bound to such a PDF stay valid until the bank is rebound.
    var pdfs=Object.create(null);pdfs[manifest.pdfHash]=true;
    (Array.isArray(manifest.questionPagesIdenticalTo)?manifest.questionPagesIdenticalTo:[]).forEach(function(alias){
      if(typeof alias==="string"&&/^[a-f0-9]{32}$/.test(alias)){pdfs[alias]=true;}
    });
    var priorSource=reviewedPriorSource(worksheet,manifest.levelCode,manifest.pdfHash,native);
    return {worksheet:worksheet,known:known,pdf:manifest.pdfHash,pdfs:pdfs,native:native,binding:binding,priorSource:priorSource,
      key:worksheet+":"+binding+":"+ids.sort().join(",")+(priorSource?":reviewed-scale":"")};
  }
  function waitForConfig(deadline){
    var cfg=config(),doc=root&&root.document;
    if(cfg||!doc||doc.readyState==="complete"){return Promise.resolve(cfg);}
    return new Promise(function(resolve){
      var timer,done=false;
      function finish(){
        if(done){return;}done=true;clearTimeout(timer);
        if(typeof doc.removeEventListener==="function"){doc.removeEventListener("DOMContentLoaded",finish);}
        if(root&&typeof root.removeEventListener==="function"){root.removeEventListener("load",finish);}
        resolve(config());
      }
      doc.addEventListener("DOMContentLoaded",finish,{once:true});
      if(root&&typeof root.addEventListener==="function"){root.addEventListener("load",finish,{once:true});}
      timer=setTimeout(finish,Math.max(0,deadline-Date.now()));
    });
  }
  function request(cfg,source,fetchImpl,deadline){
    var remaining=deadline-Date.now();
    if(remaining<=0){return Promise.reject(new Error("CURATED_HINTS_TIMEOUT"));}
    var url=cfg.url+"/rest/v1/"+TABLE+"?select=exercise_id,hint_1,hint_2,hint_3,source_pdf_hash,source_native_sha256"+
      "&exercise_id=like."+encodeURIComponent(source.worksheet+"-Q*");
    if(source.edition){
      url=cfg.url+"/rest/v1/"+EDITION_TABLE+"?select=edition_id,exercise_id,source_pdf_hash,source_pdf_sha256,canonical_source_sha256,canonical_question_sha256,canonical_item_id,source_exercise_sha256,hint_1,hint_2,hint_3,status"+
        "&edition_id=eq."+encodeURIComponent(source.edition)+"&source_pdf_hash=eq."+source.pdf+
        "&source_pdf_sha256=eq."+source.pdfSha+"&canonical_source_sha256=eq."+source.canonical+
        "&status=eq.verified&exercise_id=like."+encodeURIComponent(source.worksheet+"-Q*");
    }
    var controller=typeof AbortController==="function"?new AbortController():null,timer;
    var timeout=new Promise(function(_,reject){timer=setTimeout(function(){
      if(controller){controller.abort();}reject(new Error("CURATED_HINTS_TIMEOUT"));
    },remaining);});
    var work=Promise.resolve().then(function(){
      if(Date.now()>=deadline){throw new Error("CURATED_HINTS_TIMEOUT");}
      return fetchImpl(url,{method:"GET",
      headers:{apikey:cfg.key,Accept:"application/json"},cache:"no-store",credentials:"omit",
      signal:controller?controller.signal:undefined});}).then(function(response){
      if(!response||!response.ok)return response;
      return Promise.resolve(response.json()).then(function(rows){return {ok:true,json:function(){return rows;}};});
    });
    return Promise.race([work,timeout]).then(function(rows){clearTimeout(timer);if(Date.now()>=deadline){throw new Error("CURATED_HINTS_TIMEOUT");}return rows;},function(error){clearTimeout(timer);throw error;});
  }
  function publicRow(row){
    return row&&Object.keys(row).every(function(k){
      return /^(exercise_id|hint_[123]|source_pdf_hash|source_native_sha256|edition_id|source_pdf_sha256|canonical_source_sha256|canonical_question_sha256|canonical_item_id|source_exercise_sha256|status)$/.test(k);
    });
  }
  function rowKey(source,cfg){return "full:"+cfg.url+":"+source.pdf;}
  function retryAfterMs(manifest){
    var source=scope(manifest),cfg=config();
    return source&&cfg?remainingWait(rowKey(source,cfg)):0;
  }
  function isRetrying(manifest){
    var source=scope(manifest),entry=source&&loaded[source.key];
    return !!(entry&&!entry.ready&&entry.rateLimited);
  }
  function validatedSets(rows,source){
      var sets=Object.create(null);
      if(!Array.isArray(rows)||rows.length>1000){throw new Error("CURATED_HINTS_ROWS");}
      var seen=Object.create(null);
      rows.forEach(function(row){var id=row&&row.exercise_id;if(typeof id==="string"){seen[id]=(seen[id]||0)+1;}});
      rows.forEach(function(row){
        var id=row&&row.exercise_id;
        if(!source.known[id]||seen[id]!==1){return;}
        if(source.edition){
          var ex=source.known[id];
          if(row.status!=="verified"||row.edition_id!==source.edition||row.source_pdf_hash!==source.pdf||
            row.source_pdf_sha256!==source.pdfSha||row.canonical_source_sha256!==source.canonical||
            row.canonical_question_sha256!==ex.canonicalQuestionSha256||row.canonical_item_id!==ex.canonicalItemId||
            row.source_exercise_sha256!==ex.sourceExerciseSha256){return;}
        }else{
          var prior=source.priorSource;
          if(!(prior&&row.source_pdf_hash===prior.pdf&&row.source_native_sha256===prior.native)&&
              (typeof row.source_pdf_hash!=="string"||source.pdfs[row.source_pdf_hash]!==true||
              (source.native&&row.source_native_sha256!==source.native))){return;}
        }
        var hints=[row.hint_1,row.hint_2,row.hint_3].map(function(item){return typeof item==="string"?item.trim():"";});
        if(!hints.every(function(item){return item&&item.length<=MAX_HINT;})){return;}
        var itemBinding=source.edition?JSON.stringify([source.binding,id,source.known[id].canonicalQuestionSha256,
          source.known[id].canonicalItemId,source.known[id].sourceExerciseSha256]):source.binding;
        sets[id]={hints:hints,binding:itemBinding,revision:JSON.stringify([itemBinding,id,hints])};
      });
      return sets;
  }
  function prefetch(manifest,options){
    var source=scope(manifest),opts=options||{};
    var fetchImpl=opts.fetch||(root&&typeof root.fetch==="function"?root.fetch.bind(root):null);
    if(!source||!fetchImpl){return Promise.resolve(0);}
    if(loaded[source.key]){return loaded[source.key].promise;}
    var deadline=Date.now()+TIMEOUT_MS;
    var entry={sets:Object.create(null),promise:null,ready:false};loaded[source.key]=entry;
    entry.promise=(opts.config?Promise.resolve(config(opts.config)):waitForConfig(deadline)).then(function(cfg){
      if(!cfg){throw new Error("CURATED_HINTS_CONFIG");}
      return verifyTaskText(source).then(async function(){
        var proof=fullProofs[source.pdf],attempt=0;
        function current(){return loaded[source.key]===entry;}
        return readHintJson(proof?rowKey(source,cfg):null,function(){
          return request(cfg,source,fetchImpl,attempt++?Date.now()+TIMEOUT_MS:deadline);
        },function(rows){return validatedSets(rows,source);},function(ms){
          if(ms>0)entry.rateLimited=true;
          if(opts.onWait)opts.onWait(ms);
        },async function(sets,rows){
          var ids=Object.keys(sets).sort();
          if(!root.crypto||!root.crypto.subtle||ids.length!==rows.length||ids.length!==Object.keys(source.known).length||!rows.every(publicRow))return false;
          var triples=ids.map(function(id){return [id,sets[id].hints];});
          return await digest(new TextEncoder().encode(JSON.stringify(triples)))===proof[1];
        },{current:current});
      });
    }).then(function(sets){
      entry.sets=sets;
      entry.ready=true;
      return Object.keys(entry.sets).length;
    }).catch(function(){if(loaded[source.key]===entry){delete loaded[source.key];}return 0;});
    return entry.promise;
  }
  function get(manifest,exerciseId){
    var source=scope(manifest),entry=source&&loaded[source.key],set=entry&&entry.sets[exerciseId];
    return set?{hints:set.hints.slice(),binding:set.binding,revision:set.revision}:null;
  }
  function status(manifest,exerciseId){
    var source=scope(manifest),entry=source&&loaded[source.key];
    return entry&&entry.ready?(entry.sets[exerciseId]?"available":"missing"):"unavailable";
  }
  function invalidate(manifest){var source=scope(manifest);if(source){delete loaded[source.key];}}
  return {readHintJson:readHintJson,retryHintGet:retryHintGet,readManifest:readManifest,staticManifestPath:staticManifestPath,retryAfterMs:retryAfterMs,isRetrying:isRetrying,
    prefetch:prefetch,get:get,status:status,invalidate:invalidate,table:TABLE,editionTable:EDITION_TABLE,
    isEditionManifest:editionManifest,validateViewerBinding:validateViewerBinding,reviewedPriorSource:reviewedPriorSource};
});
