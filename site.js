(function(){
  var C = window.KIT_CONFIG || {};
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
    if (C.whatsapp) a.href = 'https://wa.me/' + C.whatsapp.replace(/\D/g,'') + '?text=' + encodeURIComponent(msg);
    else a.style.display = 'none';
  });
  var buyMsg = 'Ciao! Vorrei acquistare il Kit Candidatura Docente a ' + (C.prezzo||'') + '€. Come posso pagare?';
  document.querySelectorAll('[data-buy]').forEach(function(a){
    if (C.whatsapp){
      a.href = 'https://wa.me/' + C.whatsapp.replace(/\D/g,'') + '?text=' + encodeURIComponent(buyMsg);
      a.target = '_blank'; a.rel = 'noopener';
    } else if (!a.getAttribute('href') || a.getAttribute('href') === '#') {
      a.href = (location.pathname.indexOf('app.html') !== -1 ? 'index.html' : '') + '#come-pagare';
    }
  });
  document.querySelectorAll('[data-mail]').forEach(function(a){
    if (C.email) a.href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('Ricevuta bonifico – Kit Candidatura Docente') + '&body=' + encodeURIComponent(msg);
    else a.style.display = 'none';
  });
})();
