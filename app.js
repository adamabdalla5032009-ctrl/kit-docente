(function(){
  'use strict';
  var STORE = 'kcd_data_v1', UNLOCK = 'kcd_unlock_v1';
  var CODES = window.KIT_CODES || [];

  /* ---------- helpers ---------- */
  function $(s, r){ return (r||document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function t(s){ return (s || '').trim(); }
  function fmtDate(iso){ if(!iso) return ''; var p = iso.split('-'); return p.length===3 ? p[2]+'/'+p[1]+'/'+p[0] : iso; }
  function parseISO(iso){ if(!iso) return null; var p = iso.split('-'); return Date.UTC(+p[0], +p[1]-1, +p[2]); }
  function todayISO(){ var d = new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function endOfAS(dal){ var y = +dal.slice(0,4), m = +dal.slice(5,7); return (m >= 9 ? y+1 : y) + '-08-31'; }
  function days(dal, al){ if (dal && !al){ var e = endOfAS(dal), td = todayISO(); al = td < e ? td : e; } var a = parseISO(dal), b = parseISO(al || todayISO()); if(a==null||b==null||b<a) return 0; return Math.round((b-a)/86400000)+1; }
  function annoScol(iso){ if(!iso) return ''; var y = +iso.slice(0,4), m = +iso.slice(5,7); var s = m >= 9 ? y : y-1; return s + '/' + String(s+1).slice(2); }
  function sha256(str){
    var buf = new TextEncoder().encode(str);
    return crypto.subtle.digest('SHA-256', buf).then(function(h){
      return Array.prototype.map.call(new Uint8Array(h), function(b){ return b.toString(16).padStart(2,'0'); }).join('');
    });
  }
  function track(k){ if (window.kitHit) window.kitHit(k); }
  function normCode(c){ return (c||'').toUpperCase().replace(/[^A-Z0-9]/g,''); }

  /* ---------- repeaters ---------- */
  var REP = {
    titoli: { title:'Titolo', fields:[
      {k:'tipo', l:'Tipo *', type:'select', s:'s3', opts:['Laurea magistrale','Laurea magistrale a ciclo unico','Laurea specialistica','Laurea (vecchio ordinamento)','Laurea triennale','Diploma accademico di II livello (AFAM)','Diploma accademico di I livello (AFAM)','Diploma di istruzione secondaria superiore','Master universitario di I livello','Master universitario di II livello','Dottorato di ricerca','Diploma di specializzazione','Altro titolo']},
      {k:'nome', l:'Denominazione *', s:'s3', ph:'Es. Filologia moderna'},
      {k:'classe', l:'Classe di laurea', s:'s2', ph:'Es. LM-14'},
      {k:'ente', l:'Università / Istituto *', s:'s4', ph:'Es. Università degli Studi di Napoli Federico II'},
      {k:'data', l:'Data di conseguimento *', type:'date', s:'s3'},
      {k:'voto', l:'Voto', s:'s3', ph:'Es. 110/110 e lode'}
    ]},
    abil: { title:'Titolo abilitante / CFU', fields:[
      {k:'tipo', l:'Tipo *', type:'select', s:'s3', opts:['24 CFU nelle discipline antropo-psico-pedagogiche (D.M. 616/2017)','Percorso abilitante da 60 CFU','Percorso abilitante da 30 CFU','Percorso abilitante da 36 CFU','Abilitazione all\'insegnamento','Specializzazione per le attività di sostegno (TFA)','Superamento di concorso','Altro']},
      {k:'classe', l:'Classe di concorso / grado', s:'s3', ph:'Es. A022 oppure Secondaria di I grado'},
      {k:'ente', l:'Ente / Università', s:'s3', ph:'Es. Università di Bologna'},
      {k:'data', l:'Data di conseguimento', type:'date', s:'s3'}
    ]},
    servizi: { title:'Servizio', fields:[
      {k:'scuola', l:'Scuola *', s:'s4', ph:'Es. I.C. "G. Verdi"'},
      {k:'comune', l:'Comune', s:'s2', ph:'Es. Milano'},
      {k:'posto', l:'Classe di concorso / posto *', s:'s3', ph:'Es. A022 oppure Sostegno ADMM'},
      {k:'tipo', l:'Tipo di incarico', type:'select', s:'s3', opts:['Supplenza breve e saltuaria','Supplenza fino al termine delle attività didattiche','Supplenza annuale','Incarico da interpello','Incarico da MAD','Altro']},
      {k:'dal', l:'Dal *', type:'date', s:'s2'},
      {k:'al', l:'Al', type:'date', s:'s2', hint:'Vuoto = in corso'},
      {k:'ore', l:'Ore settimanali', s:'s1', ph:'18'},
      {k:'natura', l:'Scuola', type:'select', s:'s1', opts:['Statale','Paritaria']}
    ]},
    esp: { title:'Esperienza', fields:[
      {k:'ruolo', l:'Ruolo *', s:'s3', ph:'Es. Educatrice, tutor doposcuola'},
      {k:'datore', l:'Presso *', s:'s3', ph:'Es. Cooperativa Arcobaleno, Napoli'},
      {k:'dal', l:'Dal', type:'date', s:'s2'},
      {k:'al', l:'Al', type:'date', s:'s2', hint:'Vuoto = in corso'},
      {k:'desc', l:'Attività principali', type:'textarea', ph:'Es. Supporto allo studio per alunni con BES, gruppi da 10 ragazzi'}
    ]},
    cert: { title:'Certificazione / corso', fields:[
      {k:'tipo', l:'Tipo', type:'select', s:'s2', opts:['Certificazione linguistica','Certificazione informatica','Corso di formazione','Corso CLIL','Corso di perfezionamento','Altro']},
      {k:'nome', l:'Titolo *', s:'s4', ph:'Es. Cambridge B2 First / EIPASS 7 moduli / Didattica inclusiva'},
      {k:'ente', l:'Ente', s:'s2', ph:'Es. Cambridge Assessment'},
      {k:'data', l:'Data', type:'date', s:'s2'},
      {k:'dett', l:'Livello / ore', s:'s2', ph:'Es. B2 oppure 25 ore'}
    ]},
    lingue: { title:'Lingua straniera', fields:[
      {k:'lingua', l:'Lingua *', s:'s2', ph:'Es. Inglese'},
      {k:'livello', l:'Livello (QCER)', type:'select', s:'s2', opts:['A1','A2','B1','B2','C1','C2']},
      {k:'cert', l:'Certificazione', s:'s2', ph:'Es. IELTS 6.5'}
    ]}
  };

  var state = { campi:{}, titoli:[], abil:[], servizi:[], esp:[], cert:[], lingue:[], esempio:false };

  function fieldHTML(rep, i, f, val){
    var id = rep+'_'+i+'_'+f.k, v = val == null ? '' : val, input;
    if (f.type === 'select'){
      input = '<select id="'+id+'" data-rep="'+rep+'" data-i="'+i+'" data-k="'+f.k+'">' + f.opts.map(function(o){ return '<option'+(o===v?' selected':'')+'>'+esc(o)+'</option>'; }).join('') + '</select>';
    } else if (f.type === 'textarea'){
      input = '<textarea id="'+id+'" data-rep="'+rep+'" data-i="'+i+'" data-k="'+f.k+'" placeholder="'+esc(f.ph||'')+'">'+esc(v)+'</textarea>';
    } else {
      input = '<input type="'+(f.type||'text')+'" id="'+id+'" data-rep="'+rep+'" data-i="'+i+'" data-k="'+f.k+'" value="'+esc(v)+'" placeholder="'+esc(f.ph||'')+'">';
    }
    return '<div class="f '+(f.s||'')+'"><label class="l" for="'+id+'">'+esc(f.l)+'</label>'+input+(f.hint?'<span class="hint">'+esc(f.hint)+'</span>':'')+'</div>';
  }
  function renderRep(rep){
    var box = $('#rep-'+rep), def = REP[rep];
    box.innerHTML = state[rep].map(function(item, i){
      return '<div class="rep"><div class="rep-head"><span>'+def.title+' '+(i+1)+'</span><button type="button" class="rm" data-rm="'+rep+'" data-i="'+i+'">Rimuovi</button></div><div class="fgrid">' +
        def.fields.map(function(f){ return fieldHTML(rep, i, f, item[f.k]); }).join('') + '</div></div>';
    }).join('');
  }
  function addItem(rep, quiet){
    var item = {};
    REP[rep].fields.forEach(function(f){ item[f.k] = f.type === 'select' ? f.opts[0] : ''; });
    if (rep === 'lingue') item.livello = 'B1';
    if (rep === 'servizi') item.natura = 'Statale';
    state[rep].push(item); renderRep(rep); save(); update();
    if (quiet) return;
    var last = $('#rep-'+rep).lastElementChild; if (last) { var inp = last.querySelector('input,select'); if (inp) inp.focus(); }
  }

  /* ---------- persistence ---------- */
  var saveTimer;
  function save(){
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function(){
      try { localStorage.setItem(STORE, JSON.stringify(state)); $('#savedMsg').textContent = 'Salvato su questo dispositivo ✓'; } catch(e){}
    }, 250);
  }
  function load(){
    try { var s = JSON.parse(localStorage.getItem(STORE) || 'null'); if (s) Object.keys(state).forEach(function(k){ if (s[k]) state[k] = s[k]; }); } catch(e){}
    Object.keys(state.campi).forEach(function(k){ var el = document.getElementById(k); if (el) el.value = state.campi[k]; });
    Object.keys(REP).forEach(renderRep);
    if (!state.titoli.length) { addItem('titoli', true); }
  }

  /* ---------- derived data ---------- */
  function g(){ return state.campi.genere || 'f'; }
  function wd(f, m, n){ var x = g(); return x === 'f' ? f : x === 'm' ? m : n; }
  function C(k){ return t(state.campi[k]); }
  function fullName(){ return (C('nome') + ' ' + C('cognome')).trim(); }
  function servSorted(){
    return state.servizi.filter(function(s){ return t(s.scuola) || t(s.dal); }).slice().sort(function(a,b){ return (b.dal||'').localeCompare(a.dal||''); });
  }
  function espSorted(){ return state.esp.filter(function(e){ return t(e.ruolo) || t(e.datore); }).slice().sort(function(a,b){ return (b.dal||'').localeCompare(a.dal||''); }); }
  function titoliF(){ return state.titoli.filter(function(x){ return t(x.nome) || t(x.ente); }); }
  function abilF(){ return state.abil.filter(function(x){ return t(x.tipo) && (t(x.classe) || t(x.ente) || t(x.data)); }); }
  function certF(){ return state.cert.filter(function(x){ return t(x.nome); }).slice().sort(function(a,b){ return (b.data||'').localeCompare(a.data||''); }); }
  function lingueF(){ return state.lingue.filter(function(x){ return t(x.lingua); }); }
  function totGiorni(){ return servSorted().reduce(function(a,s){ return a + days(s.dal, s.al); }, 0); }
  function perAnno(){
    var m = {};
    servSorted().forEach(function(s){ if (!s.dal) return; var a = annoScol(s.dal); m[a] = (m[a]||0) + days(s.dal, s.al); });
    return Object.keys(m).sort().reverse().map(function(a){ return {as:a, gg:m[a]}; });
  }
  function periodo(dal, al){
    if (!dal && !al) return '';
    return (dal ? fmtDate(dal) : '…') + ' – ' + (al ? fmtDate(al) : 'in corso');
  }
  function luogoFirma(){ return C('luogoFirma') || C('comune'); }
  function residenza(){
    var s = C('indirizzo'); var c = [C('cap'), C('comune')].filter(Boolean).join(' ');
    if (c) s += (s ? ', ' : '') + c; if (C('prov')) s += ' (' + C('prov').toUpperCase() + ')'; return s;
  }
  function titoloStr(x){
    var s = esc(x.tipo) + (t(x.nome) ? ' in ' + esc(x.nome) : '');
    if (t(x.classe)) s += ' (classe ' + esc(x.classe) + ')';
    return s;
  }
  function autoProfilo(){
    if (C('profilo')) return esc(C('profilo'));
    var parts = [], tit = titoliF()[0], tot = totGiorni(), n = perAnno().length;
    if (tot > 0) parts.push(wd('Docente','Docente','Docente') + ' con ' + tot + ' giorni di servizio nella scuola' + (n > 1 ? ' in ' + n + ' anni scolastici' : ''));
    else parts.push(wd('Aspirante docente','Aspirante docente','Aspirante docente'));
    var a = abilF().map(function(x){
      var tp = x.tipo;
      if (/^24 CFU/.test(tp)) return '24 CFU';
      if (/sostegno/i.test(tp)) return 'specializzazione sul sostegno';
      if (/^Percorso abilitante/.test(tp)) return tp.replace(/^Percorso/, 'percorso');
      if (/^Abilitazione/.test(tp)) return 'abilitazione' + (t(x.classe) ? ' ' + x.classe : '');
      return null;
    }).filter(Boolean);
    var s = parts[0];
    if (tit) s += ', ' + wd('in possesso di','in possesso di','in possesso di') + ' ' + titoloStr(tit).replace(/^./, function(c){ return c.toLowerCase(); });
    if (a.length) s += (tit ? ' e ' : ', con ') + esc(a.join(', '));
    s += '.';
    if (C('posti')) s += ' Disponibile per: ' + esc(C('posti')) + '.';
    return s;
  }

  /* ---------- documents ---------- */
  function kv(k, v){ return '<tr><td class="k">'+k+'</td><td class="v">'+v+'</td></tr>'; }
  function sec(title){ return '<div class="sec-t">'+title+'</div>'; }
  function emptyNote(s){ return '<span class="empty">'+s+'</span>'; }
  function firma(lbl){
    return '<table class="sign"><tr><td>'+esc(luogoFirma() || '__________')+', '+fmtDate(todayISO())+'</td><td class="center">'+lbl+'<div class="line"></div></td></tr></table>';
  }

  function docCV(){
    var h = '<div class="doc" data-name="CV_'+esc((C('cognome')+'_'+C('nome')).replace(/\s+/g,'_'))+'">';
    h += '<h2>CURRICULUM VITAE</h2><div class="sub">Formato europeo</div>';
    h += sec('Informazioni personali') + '<table class="kv">';
    h += kv('Nome e cognome', '<b>'+(esc(fullName()) || emptyNote('Nome e cognome'))+'</b>');
    if (C('luogoNascita') || C('dataNascita')) h += kv('Luogo e data di nascita', esc(C('luogoNascita')) + (C('dataNascita') ? ', ' + fmtDate(C('dataNascita')) : ''));
    if (C('cf')) h += kv('Codice fiscale', esc(C('cf').toUpperCase()));
    if (C('cittadinanza')) h += kv('Cittadinanza', esc(C('cittadinanza')));
    if (residenza()) h += kv('Residenza', esc(residenza()));
    if (C('tel')) h += kv('Telefono', esc(C('tel')));
    if (C('email')) h += kv('Email', esc(C('email')));
    if (C('pec')) h += kv('PEC', esc(C('pec')));
    h += '</table>';

    h += sec('Posizione per cui ci si candida') + '<table class="kv">';
    h += kv('Classi di concorso / posti', C('posti') ? '<b>'+esc(C('posti'))+'</b>' : emptyNote('Indica le classi di concorso o i posti'));
    if (C('disponibilita')) h += kv('Disponibilità', esc(C('disponibilita')));
    h += kv('Profilo', autoProfilo());
    h += '</table>';

    var sv = servSorted();
    if (sv.length){
      h += sec('Esperienza professionale nella scuola') + '<table class="kv">';
      sv.forEach(function(s){
        var gg = days(s.dal, s.al);
        h += kv(esc(periodo(s.dal, s.al)) + '<br><span class="small">a.s. '+esc(annoScol(s.dal))+'</span>',
          '<b>Docente – ' + esc(s.posto || '') + '</b><br>' + esc(s.scuola || '') + (t(s.comune) ? ', ' + esc(s.comune) : '') + (s.natura ? ' (scuola ' + esc(s.natura.toLowerCase()) + ')' : '') +
          '<br><span class="small">' + esc(s.tipo || '') + (t(s.ore) ? ' · ' + esc(s.ore) + ' ore settimanali' : '') + (gg ? ' · ' + gg + ' giorni' : '') + '</span>');
      });
      h += '</table>';
    }
    var es = espSorted();
    if (es.length){
      h += sec(sv.length ? 'Altre esperienze professionali' : 'Esperienza professionale') + '<table class="kv">';
      es.forEach(function(e){
        h += kv(esc(periodo(e.dal, e.al)), '<b>' + esc(e.ruolo) + '</b><br>' + esc(e.datore) + (t(e.desc) ? '<br><span class="small">' + esc(e.desc) + '</span>' : ''));
      });
      h += '</table>';
    }

    var ti = titoliF(), ab = abilF();
    h += sec('Istruzione e formazione') + '<table class="kv">';
    if (!ti.length && !ab.length) h += kv('', emptyNote('Aggiungi i tuoi titoli di studio'));
    ti.forEach(function(x){
      h += kv(esc(fmtDate(x.data)), '<b>' + titoloStr(x) + '</b><br>' + esc(x.ente) + (t(x.voto) ? '<br><span class="small">Votazione: ' + esc(x.voto) + '</span>' : ''));
    });
    ab.forEach(function(x){
      h += kv(esc(fmtDate(x.data)), '<b>' + esc(x.tipo) + '</b>' + (t(x.classe) ? '<br>' + esc(x.classe) : '') + (t(x.ente) ? '<br><span class="small">' + esc(x.ente) + '</span>' : ''));
    });
    h += '</table>';

    var ce = certF();
    if (ce.length){
      h += sec('Certificazioni e corsi') + '<table class="kv">';
      ce.forEach(function(x){
        h += kv(esc(fmtDate(x.data)), '<b>' + esc(x.nome) + '</b>' + (t(x.dett) ? ' – ' + esc(x.dett) : '') + '<br><span class="small">' + esc(x.tipo) + (t(x.ente) ? ' · ' + esc(x.ente) : '') + '</span>');
      });
      h += '</table>';
    }

    h += sec('Competenze personali') + '<table class="kv">';
    h += kv('Lingua madre', esc(C('madrelingua') || 'Italiano'));
    lingueF().forEach(function(x){ h += kv('Altre lingue', esc(x.lingua) + ' – livello ' + esc(x.livello) + ' (QCER)' + (t(x.cert) ? ' · ' + esc(x.cert) : '')); });
    if (C('digitali')) h += kv('Competenze digitali', esc(C('digitali')));
    if (C('relazionali')) h += kv('Competenze relazionali e organizzative', esc(C('relazionali')));
    if (C('patente')) h += kv('Patente', esc(C('patente')));
    h += '</table>';

    if (C('ulteriori')) h += sec('Ulteriori informazioni') + '<p>' + esc(C('ulteriori')) + '</p>';

    h += '<div class="sec"><p class="small just">' + wd('La sottoscritta','Il sottoscritto','Il/La sottoscritto/a') + ' dichiara che le informazioni riportate nel presente curriculum corrispondono al vero ai sensi degli artt. 46 e 47 del D.P.R. 445/2000, consapevole delle sanzioni penali previste dall\'art. 76 del medesimo decreto in caso di dichiarazioni mendaci, e autorizza il trattamento dei dati personali ai sensi del Regolamento (UE) 2016/679 e del D.Lgs. 196/2003.</p></div>';
    h += firma('Firma');
    return h + '</div>';
  }

  function docScheda(){
    var h = '<div class="doc" data-name="Scheda_titoli_servizi_'+esc((C('cognome')+'_'+C('nome')).replace(/\s+/g,'_'))+'">';
    h += '<h2>SCHEDA RIEPILOGATIVA DEI TITOLI E DEI SERVIZI</h2>';
    h += '<div class="sub"><b>' + (esc(fullName()) || emptyNote('Nome e cognome')) + '</b>' + (C('cf') ? ' · C.F. ' + esc(C('cf').toUpperCase()) : '') + (C('tel') ? ' · ' + esc(C('tel')) : '') + (C('email') ? ' · ' + esc(C('email')) : '') + '</div>';
    if (C('posti')) h += '<p><b>Classi di concorso / posti richiesti:</b> ' + esc(C('posti')) + '</p>';

    h += '<div class="sec-t">A. Titoli di studio</div>';
    var ti = titoliF();
    if (ti.length){
      h += '<table class="grid"><tr><th>Titolo</th><th>Classe</th><th>Università / Istituto</th><th>Data</th><th>Voto</th></tr>';
      ti.forEach(function(x){ h += '<tr><td>'+esc(x.tipo)+(t(x.nome)?' in '+esc(x.nome):'')+'</td><td>'+esc(x.classe)+'</td><td>'+esc(x.ente)+'</td><td>'+fmtDate(x.data)+'</td><td>'+esc(x.voto)+'</td></tr>'; });
      h += '</table>';
    } else h += '<p class="empty">Nessun titolo inserito</p>';

    h += '<div class="sec-t">B. CFU, titoli abilitanti e specializzazioni</div>';
    var ab = abilF();
    if (ab.length){
      h += '<table class="grid"><tr><th>Titolo</th><th>Classe di concorso / grado</th><th>Ente</th><th>Data</th></tr>';
      ab.forEach(function(x){ h += '<tr><td>'+esc(x.tipo)+'</td><td>'+esc(x.classe)+'</td><td>'+esc(x.ente)+'</td><td>'+fmtDate(x.data)+'</td></tr>'; });
      h += '</table>';
    } else h += '<p class="empty">Nessuno</p>';

    h += '<div class="sec-t">C. Servizi di insegnamento</div>';
    var sv = servSorted();
    if (sv.length){
      h += '<table class="grid"><tr><th>A.S.</th><th>Scuola</th><th>Posto</th><th>Tipo</th><th>Dal</th><th>Al</th><th>Giorni</th></tr>';
      sv.forEach(function(s){ h += '<tr><td>'+esc(annoScol(s.dal))+'</td><td>'+esc(s.scuola)+(t(s.comune)?', '+esc(s.comune):'')+(s.natura?' <span class="small">('+esc(s.natura.toLowerCase())+')</span>':'')+'</td><td>'+esc(s.posto)+'</td><td>'+esc(s.tipo)+(t(s.ore)?' – '+esc(s.ore)+' h':'')+'</td><td>'+fmtDate(s.dal)+'</td><td>'+(s.al?fmtDate(s.al):'in corso')+'</td><td>'+days(s.dal,s.al)+'</td></tr>'; });
      h += '<tr class="tot"><td colspan="6">Totale giorni di servizio</td><td>'+totGiorni()+'</td></tr></table>';
      var pa = perAnno();
      h += '<p><b>Giorni di servizio per anno scolastico</b></p><table class="grid" style="width:60%"><tr><th>Anno scolastico</th><th>Giorni</th></tr>';
      pa.forEach(function(r){ h += '<tr><td>'+esc(r.as)+'</td><td>'+r.gg+(r.gg >= 180 ? ' (≥ 180)' : '')+'</td></tr>'; });
      h += '</table><p class="small">Giorni calcolati dal primo all\'ultimo giorno indicato, estremi inclusi. Indicazione orientativa: di norma almeno 180 giorni nello stesso anno scolastico valgono come anno di servizio intero. Verifica sempre i criteri dell\'avviso.</p>';
    } else h += '<p class="empty">Nessun servizio inserito</p>';

    var es = espSorted();
    if (es.length){
      h += '<div class="sec-t">D. Altre esperienze</div><table class="grid"><tr><th>Ruolo</th><th>Presso</th><th>Periodo</th></tr>';
      es.forEach(function(e){ h += '<tr><td>'+esc(e.ruolo)+'</td><td>'+esc(e.datore)+'</td><td>'+esc(periodo(e.dal,e.al))+'</td></tr>'; });
      h += '</table>';
    }
    var ce = certF(), li = lingueF();
    if (ce.length || li.length){
      h += '<div class="sec-t">' + (es.length ? 'E' : 'D') + '. Certificazioni, corsi e lingue</div><table class="grid"><tr><th>Titolo</th><th>Tipo</th><th>Ente</th><th>Data</th><th>Livello / ore</th></tr>';
      ce.forEach(function(x){ h += '<tr><td>'+esc(x.nome)+'</td><td>'+esc(x.tipo)+'</td><td>'+esc(x.ente)+'</td><td>'+fmtDate(x.data)+'</td><td>'+esc(x.dett)+'</td></tr>'; });
      li.forEach(function(x){ h += '<tr><td>Lingua '+esc(x.lingua.toLowerCase())+(t(x.cert)?' ('+esc(x.cert)+')':'')+'</td><td>Competenza linguistica</td><td></td><td></td><td>'+esc(x.livello)+'</td></tr>'; });
      h += '</table>';
    }
    h += firma('Firma');
    return h + '</div>';
  }

  function docDich(){
    var sott = wd('La sottoscritta','Il sottoscritto','Il/La sottoscritto/a'), nato = wd('nata','nato','nato/a'), resid = wd('residente','residente','residente');
    var h = '<div class="doc" data-name="Dichiarazione_sostitutiva_'+esc((C('cognome')+'_'+C('nome')).replace(/\s+/g,'_'))+'">';
    h += '<h2 class="center">DICHIARAZIONE SOSTITUTIVA DI CERTIFICAZIONE<br>E DELL\'ATTO DI NOTORIETÀ</h2>';
    h += '<div class="sub center">(artt. 46 e 47 del D.P.R. 28 dicembre 2000, n. 445)</div>';
    h += '<p class="just">' + sott + ' <b>' + (esc(fullName()) || emptyNote('Nome e cognome')) + '</b>, ' + nato + ' a ' + (esc(C('luogoNascita')) || '__________') + ' il ' + (fmtDate(C('dataNascita')) || '__/__/____') +
      ', codice fiscale ' + (esc(C('cf').toUpperCase()) || '________________') + ', ' + resid + ' a ' + (esc(C('comune') + (C('prov') ? ' (' + C('prov').toUpperCase() + ')' : '')) || '__________') + (C('indirizzo') ? ', in ' + esc(C('indirizzo')) : '') + (C('cap') ? ', CAP ' + esc(C('cap')) : '') +
      (C('tel') ? ', telefono ' + esc(C('tel')) : '') + (C('email') ? ', email ' + esc(C('email')) : '') + ',</p>';
    h += '<p class="just">consapevole delle sanzioni penali previste dall\'art. 76 del D.P.R. 445/2000 per le ipotesi di falsità in atti e dichiarazioni mendaci, nonché della decadenza dai benefici eventualmente conseguiti sulla base di dichiarazioni non veritiere, ai sensi dell\'art. 75 del medesimo decreto,</p>';
    h += '<p class="center"><b>DICHIARA</b></p>';
    var n = 0;
    var ti = titoliF();
    if (ti.length){
      n++; h += '<p><b>' + n + ')</b> di essere in possesso dei seguenti titoli di studio:</p><ul>';
      ti.forEach(function(x){ h += '<li>' + titoloStr(x) + ', presso ' + esc(x.ente) + (x.data ? ' in data ' + fmtDate(x.data) : '') + (t(x.voto) ? ', con votazione ' + esc(x.voto) : '') + ';</li>'; });
      h += '</ul>';
    }
    var ab = abilF();
    if (ab.length){
      n++; h += '<p><b>' + n + ')</b> di essere in possesso dei seguenti titoli abilitanti, specializzazioni e crediti formativi:</p><ul>';
      ab.forEach(function(x){ h += '<li>' + esc(x.tipo) + (t(x.classe) ? ' – ' + esc(x.classe) : '') + (t(x.ente) ? ', presso ' + esc(x.ente) : '') + (x.data ? ', in data ' + fmtDate(x.data) : '') + ';</li>'; });
      h += '</ul>';
    }
    var sv = servSorted();
    if (sv.length){
      n++; h += '<p><b>' + n + ')</b> di aver prestato i seguenti servizi di insegnamento:</p>';
      h += '<table class="grid"><tr><th>A.S.</th><th>Istituzione scolastica</th><th>Posto / classe di concorso</th><th>Dal</th><th>Al</th><th>Giorni</th></tr>';
      sv.forEach(function(s){ h += '<tr><td>'+esc(annoScol(s.dal))+'</td><td>'+esc(s.scuola)+(t(s.comune)?', '+esc(s.comune):'')+(s.natura?' ('+esc(s.natura.toLowerCase())+')':'')+'</td><td>'+esc(s.posto)+'</td><td>'+fmtDate(s.dal)+'</td><td>'+(s.al?fmtDate(s.al):'in corso')+'</td><td>'+days(s.dal,s.al)+'</td></tr>'; });
      h += '<tr class="tot"><td colspan="5">Totale</td><td>'+totGiorni()+'</td></tr></table>';
    }
    var ce = certF();
    if (ce.length){
      n++; h += '<p><b>' + n + ')</b> di essere in possesso delle seguenti certificazioni e attestati:</p><ul>';
      ce.forEach(function(x){ h += '<li>' + esc(x.nome) + (t(x.dett) ? ' (' + esc(x.dett) + ')' : '') + (t(x.ente) ? ', ente certificatore: ' + esc(x.ente) : '') + (x.data ? ', in data ' + fmtDate(x.data) : '') + ';</li>'; });
      h += '</ul>';
    }
    if (!n) h += '<p class="empty">Aggiungi titoli, servizi o certificazioni: compariranno qui.</p>';
    h += '<p class="just">' + sott + ' dichiara inoltre di essere ' + wd('informata','informato','informato/a') + ', ai sensi del Regolamento (UE) 2016/679, che i dati personali raccolti saranno trattati, anche con strumenti informatici, esclusivamente nell\'ambito del procedimento per il quale la presente dichiarazione viene resa.</p>';
    h += firma(wd('La dichiarante','Il dichiarante','Il/La dichiarante') + '<br><span class="small">(firma leggibile)</span>');
    h += '<p class="small" style="margin-top:8mm">Si allega copia di un documento di identità in corso di validità (art. 38 del D.P.R. 445/2000).</p>';
    return h + '</div>';
  }

  var DOCS = { cv: docCV, scheda: docScheda, dich: docDich };
  var current = 'cv';

  /* ---------- render ---------- */
  var upTimer;
  function update(){
    clearTimeout(upTimer);
    upTimer = setTimeout(function(){
      $('#docView').innerHTML = DOCS[current]();
      markSteps();
    }, 120);
  }
  function markSteps(){
    var done = {
      's-anag': C('nome') && C('cognome') && C('cf') && C('comune'),
      's-pos': C('posti'),
      's-tit': titoliF().length,
      's-abil': abilF().length,
      's-serv': servSorted().length,
      's-esp': espSorted().length,
      's-cert': certF().length,
      's-comp': lingueF().length || C('digitali')
    };
    $$('.steps-nav a').forEach(function(a){ var id = a.getAttribute('href').slice(1); if (id in done) a.classList.toggle('done', !!done[id]); });
  }

  /* ---------- unlock ---------- */
  function isUnlocked(){ return document.body.classList.contains('unlocked'); }
  function setUnlocked(on){
    document.body.classList.toggle('locked', !on);
    document.body.classList.toggle('unlocked', on);
    $('#badge').className = 'badge ' + (on ? 'badge-ok' : 'badge-lock');
    $('#badge').textContent = on ? '✓ Kit sbloccato' : '🔒 Modalità anteprima';
    $('#unlockForm').style.display = on ? 'none' : '';
    $('#noCode').style.display = on ? 'none' : '';
  }
  function checkStored(){
    var h = localStorage.getItem(UNLOCK);
    setUnlocked(!!(h && CODES.indexOf(h) !== -1));
  }
  $('#unlockForm').addEventListener('submit', function(e){
    e.preventDefault();
    var code = normCode($('#codeInput').value), msg = $('#unlockMsg');
    if (code.length < 8){ msg.textContent = 'Inserisci il codice completo, del tipo KCD-XXXX-XXXX.'; msg.style.color = '#b42318'; return; }
    if (!window.crypto || !crypto.subtle){ msg.textContent = 'Il tuo browser non supporta la verifica del codice. Prova con Chrome o Safari aggiornati.'; msg.style.color = '#b42318'; return; }
    sha256(code).then(function(h){
      if (CODES.indexOf(h) !== -1){
        localStorage.setItem(UNLOCK, h); setUnlocked(true);
        msg.textContent = 'Codice valido! Ora puoi scaricare i tuoi documenti.'; msg.style.color = '#137a3e'; track('sblocchi');
        $('#codeHelp').hidden = true;
      } else { msg.textContent = 'Codice non valido. Controlla di averlo scritto bene (es. KCD-7KQ2-M9XA).'; msg.style.color = '#b42318'; $('#codeHelp').hidden = false; }
    });
  });

  /* ---------- downloads ---------- */
  function missing(){
    var m = [];
    if (!C('nome') || !C('cognome')) m.push('nome e cognome');
    if (!C('cf')) m.push('codice fiscale');
    if (!C('dataNascita') || !C('luogoNascita')) m.push('luogo e data di nascita');
    if (!C('comune')) m.push('comune di residenza');
    if (!C('tel') && !C('email')) m.push('telefono o email');
    if (!titoliF().length) m.push('almeno un titolo di studio');
    return m;
  }
  function guard(){
    if (!isUnlocked()){
      $('.lock-cta').scrollIntoView({behavior:'smooth', block:'center'});
      $('#codeInput').focus();
      return false;
    }
    if (state.esempio && !confirm('Questi sono i dati di ESEMPIO, non i tuoi. Vuoi scaricarli lo stesso?')) return false;
    var m = missing();
    if (m.length && !confirm('Mancano alcuni dati: ' + m.join(', ') + '.\n\nVuoi scaricare lo stesso?')) return false;
    return true;
  }
  $('#btnPdf').addEventListener('click', function(){
    if (!guard()) return;
    track('download-pdf');
    var html = DOCS[current](), root = $('#print-root');
    root.innerHTML = html;
    var name = root.firstElementChild.getAttribute('data-name');
    var old = document.title; document.title = name;
    document.body.classList.add('printing');
    var done = function(){ document.title = old; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(function(){ window.print(); }, 50);
  });
  var WORD_CSS = 'body{font-family:Arial,sans-serif;font-size:10pt;line-height:1.35;color:#111}' +
    'h2{font-size:15pt;margin:0 0 2pt}.sub{color:#555;font-size:9.5pt;margin-bottom:12pt}.center{text-align:center}.just{text-align:justify}' +
    '.sec-t{font-size:10.5pt;font-weight:bold;text-transform:uppercase;color:#1f3f99;border-bottom:1.5pt solid #1f3f99;padding-bottom:2pt;margin:14pt 0 6pt}' +
    'table{border-collapse:collapse;width:100%}table.kv td{border:none;padding:2pt 5pt;vertical-align:top}table.kv td.k{width:30%;text-align:right;color:#444;font-size:9pt}' +
    'table.grid th,table.grid td{border:1pt solid #9aa3b5;padding:3pt 4pt;font-size:9pt;vertical-align:top;text-align:left}table.grid th{background:#eef1f8}' +
    'tr.tot td{font-weight:bold}table.sign td{border:none;width:50%;vertical-align:top;padding-top:24pt}.line{border-bottom:1pt solid #333;height:24pt}' +
    '.small{font-size:8.5pt;color:#444}.empty{color:#999;font-style:italic}p{margin:0 0 6pt}' +
    '@page Section1{size:21cm 29.7cm;margin:1.6cm 1.5cm}div.Section1{page:Section1}';
  $('#btnWord').addEventListener('click', function(){
    if (!guard()) return;
    track('download-word');
    var tmp = document.createElement('div'); tmp.innerHTML = DOCS[current]();
    var docEl = tmp.firstElementChild, name = docEl.getAttribute('data-name');
    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + esc(name) + '</title><style>' + WORD_CSS + '</style></head><body><div class="Section1">' + docEl.innerHTML + '</div></body></html>';
    var blob = new Blob(['﻿', html], {type:'application/msword'});
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.doc';
    document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });
  $('#btnHelp').addEventListener('click', function(){ var h = $('#pdfHelp'); h.style.display = h.style.display === 'none' ? '' : 'none'; });
  $('#btnReset').addEventListener('click', function(){
    if (!confirm('Vuoi cancellare tutti i dati inseriti da questo dispositivo? Il codice di sblocco resta valido.')) return;
    localStorage.removeItem(STORE); location.reload();
  });

  /* ---------- events ---------- */
  $$('.out-tab').forEach(function(b){
    b.addEventListener('click', function(){
      $$('.out-tab').forEach(function(x){ x.classList.remove('active'); }); b.classList.add('active');
      current = b.getAttribute('data-doc'); update();
    });
  });
  $('#kitForm').addEventListener('input', onInput);
  $('#kitForm').addEventListener('change', onInput);
  function onInput(e){
    var el = e.target;
    if (state.esempio && (el.id === 'nome' || el.id === 'cognome' || el.id === 'cf')){ state.esempio = false; exampleUI(); }
    if (el.dataset.rep){ state[el.dataset.rep][+el.dataset.i][el.dataset.k] = el.value; }
    else if (el.id){ state.campi[el.id] = el.value; }
    save(); update();
  }
  $('#kitForm').addEventListener('click', function(e){
    var add = e.target.closest('[data-add]'), rm = e.target.closest('[data-rm]');
    if (add) addItem(add.getAttribute('data-add'));
    if (rm){ var r = rm.getAttribute('data-rm'); state[r].splice(+rm.getAttribute('data-i'), 1); renderRep(r); save(); update(); }
  });
  $$('.doc-frame').forEach(function(f){ f.addEventListener('copy', function(e){ if (!isUnlocked()) e.preventDefault(); }); f.addEventListener('contextmenu', function(e){ if (!isUnlocked()) e.preventDefault(); }); });

  /* ---------- example ---------- */
  var EXAMPLE = {
    campi: { nome:'Giulia', cognome:'Esposito', genere:'f', luogoNascita:'Napoli (NA)', dataNascita:'1994-03-12', cf:'XXXXXXXXXXXXXXXX', cittadinanza:'Italiana',
      indirizzo:'Via Roma 1', cap:'20100', comune:'Milano', prov:'MI', tel:'333 000 0000', email:'giulia.esempio@email.it', pec:'', luogoFirma:'Milano',
      posti:'A022 Italiano, storia e geografia (sec. I grado); A012 Discipline letterarie (sec. II grado); sostegno ADMM', profilo:'',
      disponibilita:'Immediata, anche per supplenze brevi', madrelingua:'Italiano', patente:'B, automunita',
      digitali:'Registro elettronico (Argo, ClasseViva), Google Workspace for Education, LIM, Canva, Office',
      relazionali:'Lavoro in team con docenti e famiglie, gestione della classe, didattica inclusiva', ulteriori:'' },
    titoli: [{ tipo:'Laurea magistrale', nome:'Filologia moderna', classe:'LM-14', ente:'Università degli Studi di Napoli Federico II', data:'2019-10-24', voto:'110/110 e lode' }],
    abil: [
      { tipo:'24 CFU nelle discipline antropo-psico-pedagogiche (D.M. 616/2017)', classe:'', ente:'Università degli Studi di Napoli Federico II', data:'2020-06-15' },
      { tipo:'Percorso abilitante da 60 CFU', classe:'A022', ente:'Università degli Studi di Milano', data:'2025-07-10' }
    ],
    servizi: [
      { scuola:'I.C. "G. Verdi"', comune:'Milano', posto:'A022', tipo:'Supplenza fino al termine delle attività didattiche', dal:'2025-10-06', al:'2026-01-11', ore:'18', natura:'Statale' },
      { scuola:'I.C. "A. Manzoni"', comune:'Milano', posto:'Sostegno ADMM', tipo:'Supplenza annuale', dal:'2024-09-12', al:'2025-03-14', ore:'18', natura:'Statale' },
      { scuola:'I.C. "G. Parini"', comune:'Monza', posto:'A022', tipo:'Supplenza breve e saltuaria', dal:'2024-01-15', al:'2024-02-29', ore:'12', natura:'Statale' }
    ],
    esp: [{ ruolo:'Tutor doposcuola', datore:'Cooperativa Il Faro, Napoli', dal:'2019-11-01', al:'2022-06-30', desc:'Supporto allo studio per alunni della secondaria, anche con BES' }],
    cert: [
      { tipo:'Certificazione linguistica', nome:'Cambridge B2 First', ente:'Cambridge Assessment English', data:'2018-05-20', dett:'B2' },
      { tipo:'Certificazione informatica', nome:'EIPASS 7 moduli', ente:'Certipass', data:'2021-02-10', dett:'' }
    ],
    lingue: [{ lingua:'Inglese', livello:'B2', cert:'Cambridge B2 First' }, { lingua:'Francese', livello:'B1', cert:'' }]
  };
  function hasData(){ return !!(C('nome') || C('cognome') || C('cf') || titoliF().length || servSorted().length); }
  function exampleUI(){
    $('#exampleBar').hidden = !state.esempio;
    $('#btnExample').hidden = state.esempio || hasData();
  }
  $('#btnExample').addEventListener('click', function(){
    track('clic-esempio');
    if (hasData() && !confirm('Vuoi sostituire i dati che hai inserito con un esempio?')) return;
    var ex = JSON.parse(JSON.stringify(EXAMPLE));
    Object.keys(REP).forEach(function(k){ state[k] = ex[k] || []; });
    state.campi = ex.campi; state.esempio = true;
    $$('#kitForm [id]').forEach(function(el){ if (!el.dataset.rep && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) el.value = state.campi[el.id] || (el.tagName === 'SELECT' ? el.options[0].value : ''); });
    Object.keys(REP).forEach(renderRep);
    save(); update(); exampleUI();
    $('#output').scrollIntoView({behavior:'smooth'});
  });
  $('#btnClearExample').addEventListener('click', function(){
    localStorage.removeItem(STORE); location.reload();
  });
  $('#kitForm').addEventListener('input', function(){ if (!state.esempio) $('#btnExample').hidden = hasData(); });

  load(); checkStored(); update(); exampleUI();
})();
