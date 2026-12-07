(function(){
  var C = window.KIT_CONFIG || {};
  var WA = (C.whatsapp || '').replace(/\D/g,'');
  function waLink(text){ return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); }
  function openWa(a, text){ a.href = waLink(text); a.target = '_blank'; a.rel = 'noopener'; }

  document.querySelectorAll('[data-cfg]').forEach(function(el){
    var v = C[el.getAttribute('data-cfg')];
    if (v) el.textContent = v;
  });
  document.querySelectorAll('[data-show]').forEach(function(el){
    if (!C[el.getAttribute('data-show')]) el.style.display = 'none';
  });
  document.querySelectorAll('[data-copy]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var v = (C[btn.getAttribute('data-copy')] || '').replace(/\s+/g,'');
      var done = function(){ btn.textContent = 'Copiato ✓'; setTimeout(function(){ btn.textContent = 'Copia'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, done); else done();
    });
  });
  var msg = 'Ciao! Ho fatto il bonifico di ' + (C.prezzo||'') + '€ per il Kit Candidatura Docente. Ti allego la ricevuta. Il mio nome è: ';
  document.querySelectorAll('[data-wa]').forEach(function(a){
    if (WA) a.href = waLink(msg); else a.style.display = 'none';
  });
  var buyMsg = 'Ciao! Vorrei acquistare il Kit Candidatura Docente a ' + (C.prezzo||'') + '€. Come posso pagare?';
  document.querySelectorAll('[data-buy]').forEach(function(a){
    if (WA) openWa(a, buyMsg);
    else if (!a.getAttribute('href') || a.getAttribute('href') === '#') {
      a.href = (location.pathname.indexOf('app.html') !== -1 ? 'index.html' : '') + '#come-pagare';
    }
  });
  document.querySelectorAll('[data-mail]').forEach(function(a){
    if (C.email) a.href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('Ricevuta bonifico – Kit Candidatura Docente') + '&body=' + encodeURIComponent(msg);
    else a.style.display = 'none';
  });

  /* ---------- device info (only for support messages, nothing is sent automatically) ---------- */
  var UA = navigator.userAgent || '';
  var IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(UA);
  function deviceInfo(){
    var os = /iPhone/.test(UA) ? 'iPhone' : /iPad/.test(UA) ? 'iPad' : /Android/.test(UA) ? 'Android' : /Windows/.test(UA) ? 'Windows' : /Mac OS X/.test(UA) ? 'Mac' : 'altro';
    var br = /FBAN|FBAV|FB_IAB/.test(UA) ? 'browser di Facebook' : /Instagram/.test(UA) ? 'browser di Instagram' :
      /SamsungBrowser/.test(UA) ? 'Samsung Internet' : /Edg\//.test(UA) ? 'Edge' : /Firefox|FxiOS/.test(UA) ? 'Firefox' :
      /CriOS|Chrome/.test(UA) ? 'Chrome' : /Safari/.test(UA) ? 'Safari' : 'altro';
    var page = (location.pathname.split('/').pop() || 'index.html');
    var code = 'no';
    try { code = localStorage.getItem('kcd_unlock_v1') ? 'sì' : 'no'; } catch(e){}
    return 'pagina ' + page + ', ' + os + ', ' + br + ', codice inserito: ' + code;
  }
  var askMsg = 'Ciao! Ho una domanda sul Kit Candidatura Docente: ';
  function reportMsg(){ return 'Ciao! Ho un problema con il Kit Candidatura Docente.\n\nCosa succede: \n\n\n(Info per l\'assistenza: ' + deviceInfo() + ')'; }
  function wireContacts(root){
    root.querySelectorAll('[data-report]').forEach(function(a){
      if (WA) { a.addEventListener('click', function(){ a.href = waLink(reportMsg()); }); openWa(a, reportMsg()); }
      else if (C.email) a.href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('Problema – Kit Candidatura Docente') + '&body=' + encodeURIComponent(reportMsg());
      else a.style.display = 'none';
    });
    root.querySelectorAll('[data-ask]').forEach(function(a){
      if (WA) openWa(a, askMsg);
      else if (C.email) a.href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('Domanda – Kit Candidatura Docente');
      else a.style.display = 'none';
    });
  }

  /* ---------- help panel ---------- */
  var P = C.prezzo || '';
  var panel = document.createElement('div');
  panel.className = 'help-wrap';
  panel.hidden = true;
  panel.innerHTML =
    '<div class="help-backdrop" data-close></div>' +
    '<div class="help-panel" role="dialog" aria-modal="true" aria-labelledby="helpTitle">' +
      '<div class="help-head"><h2 id="helpTitle">❓ Guida rapida</h2><button class="help-x" type="button" data-close aria-label="Chiudi">×</button></div>' +
      '<div class="help-body">' +
        '<figure class="demo-gif"><a href="demo-kit.gif" target="_blank" rel="noopener"><img src="demo-kit.gif" width="390" height="720" loading="lazy" alt="Dimostrazione: compilare il modulo, vedere l&#39;anteprima, inserire il codice e scaricare i documenti"></a>' +
        '<figcaption>▶ Guarda come funziona (25 secondi) · tocca per ingrandire</figcaption></figure>' +
        '<div class="help-steps">' +
          '<div><span>1</span>Compila il modulo, anche prima di pagare</div>' +
          '<div><span>2</span>Controlla l\'anteprima dei 3 documenti</div>' +
          '<div><span>3</span>Acquista su WhatsApp (' + P + '€) e ricevi il codice</div>' +
          '<div><span>4</span>Inserisci il codice e scarica PDF o Word</div>' +
        '</div>' +
        '<details><summary>Cosa scrivo in "Classi di concorso / posti"?</summary><p>Le classi di concorso per cui ti candidi, con il nome, ad esempio <i>A022 Italiano, storia e geografia; sostegno ADMM</i>. Se non le conosci ancora, scrivi il grado di scuola: <i>scuola primaria</i>, <i>secondaria di I grado</i>.</p></details>' +
        '<details><summary>Come vengono contati i giorni di servizio?</summary><p>Dal primo all\'ultimo giorno, estremi inclusi, come nelle graduatorie. Se lasci vuoto "Al", il servizio è in corso: si conta fino a oggi, al massimo fino al 31 agosto di quell\'anno scolastico.</p></details>' +
        '<details><summary>Come salvo il PDF dal telefono?</summary><p><b>Android:</b> "Scarica PDF" → in alto scegli <b>Salva come PDF</b> → icona PDF.<br><b>iPhone:</b> "Scarica PDF" → <b>Condividi</b> → <b>Salva su File</b>.<br>Se non succede niente, probabilmente sei nel browser di Facebook: apri la pagina in Chrome o Safari.</p></details>' +
        '<details><summary>Ho pagato: quando arriva il codice?</summary><p>Appena il bonifico risulta arrivato, ' + (C.tempoConsegna || 'il prima possibile') + '. Con il bonifico istantaneo è più veloce. Il codice arriva su WhatsApp ed è del tipo <b>KCD-XXXX-XXXX</b>.</p></details>' +
        '<details><summary>Il codice non funziona</summary><p>Copialo direttamente dal messaggio, senza spazi in più, e premi "Sblocca". Se ancora non va, premi <b>Segnala un problema</b> qui sotto: lo risolviamo subito.</p></details>' +
        '<details><summary>Dove sono i miei dati? Posso cambiare telefono?</summary><p>I dati restano solo sul dispositivo e sul browser che stai usando: non li riceviamo noi. Su un altro telefono il modulo sarà vuoto, ma il tuo codice funziona anche lì. Evita la navigazione in incognito, che cancella tutto alla chiusura.</p></details>' +
        '<details><summary>Word mi mostra un avviso quando apro il file</summary><p>È normale: Word può dire che il formato non corrisponde all\'estensione. Premi <b>Sì</b> e il documento si apre. Poi puoi salvarlo come .docx con "Salva con nome".</p></details>' +
      '</div>' +
      '<div class="help-foot">' +
        '<a class="btn btn-secondary btn-sm" href="guida.html">📖 Guida completa</a>' +
        '<a class="btn btn-wa btn-sm" data-ask href="#">💬 Fai una domanda</a>' +
        '<a class="btn btn-secondary btn-sm btn-report" data-report href="#">⚠️ Segnala un problema</a>' +
      '</div>' +
    '</div>';
  document.body.appendChild(panel);

  var lastFocus = null;
  function openHelp(e){
    if (e) e.preventDefault();
    lastFocus = document.activeElement;
    panel.hidden = false;
    document.body.classList.add('help-open');
    var x = panel.querySelector('.help-x'); if (x) x.focus();
  }
  function closeHelp(){
    panel.hidden = true;
    document.body.classList.remove('help-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  panel.addEventListener('click', function(e){ if (e.target.closest('[data-close]')) closeHelp(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !panel.hidden) closeHelp(); });

  if (!document.querySelector('[data-help]') && !document.body.hasAttribute('data-nofab')) {
    var fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'help-fab'; fab.setAttribute('data-help', '');
    fab.innerHTML = '❓ Guida';
    document.body.appendChild(fab);
  }
  document.querySelectorAll('[data-help]').forEach(function(b){ b.addEventListener('click', openHelp); });
  if (location.hash === '#aiuto') openHelp();

  wireContacts(document);

  /* ---------- in-app browser warning (Facebook / Instagram) ---------- */
  var w = document.getElementById('inappWarn');
  if (w && IN_APP) w.hidden = false;

  /* ---------- contatore visite anonimo: conta solo numeri, mai i dati del modulo ---------- */
  var NS = 'kd-37bac74e', API = 'https://abacus.jasoncameron.dev/hit/' + NS + '/';
  var noTrack = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  try { if (localStorage.getItem('kcd_notrack') === '1') noTrack = true; } catch(e){}
  function hit(k){ if (noTrack) return; try { fetch(API + k, {keepalive:true}).catch(function(){}); } catch(e){} }
  window.kitHit = hit;
  var pg = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  var now = new Date(), day = now.getFullYear() + String(now.getMonth()+1).padStart(2,'0') + String(now.getDate()).padStart(2,'0');
  hit('visite'); hit('pagina-' + pg);
  try {
    if (!localStorage.getItem('kcd_seen')) { localStorage.setItem('kcd_seen', '1'); hit('visitatori'); }
    if (localStorage.getItem('kcd_seen_day') !== day) {
      localStorage.setItem('kcd_seen_day', day); hit('giorno-' + day);
      var ref = document.referrer || '';
      var src = /fbclid=/.test(location.search) || /facebook\.com|fb\.com/.test(ref) ? 'facebook' : /instagram\.com/.test(ref) ? 'instagram' :
        /whatsapp/.test(ref) ? 'whatsapp' : (!ref || ref.indexOf(location.host) !== -1) ? 'diretto' : 'altro';
      hit('fonte-' + src);
    }
  } catch(e){}
  document.addEventListener('click', function(e){
    var el = e.target.closest && e.target.closest('[data-buy],[data-report],[data-ask],[data-help]');
    if (!el) return;
    hit(el.hasAttribute('data-buy') ? 'clic-acquista' : el.hasAttribute('data-report') ? 'clic-segnala' : el.hasAttribute('data-ask') ? 'clic-domanda' : 'apri-guida');
  }, true);
})();
