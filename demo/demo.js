/* GASTRO-X demo: a kitchen stocked live from items.json, shown as the list in the study.
   The visitor marks how much of each food the meal uses and names the meal;
   the food at risk and the score are revealed only when dinner is served. */
(function () {
  'use strict';
  var K_ATRISK = 6, N_CAND = 400, TOP = 0.10;
  var URGENT_OPENED_KEYS = { tinned: 1, condiment: 1, meal: 1, cake: 1, bread: 1 };
  var MEAL_MIN = 400, MEAL_MAX = 2000;   // grams
  var FRAC = [0, 0.125, 0.5, 0.875, 1];  // not used, a little, about half, most of it, all of it
  var GROUPS = [['BR', 'BK'], ['ST'], ['M', 'F'], ['D'], ['FR', 'FV'], ['PV', 'O'], ['L']];
  var LANG_OF = { IT: 'IT', DE: 'DE', PL: 'PL', UK: 'EN' };
  var NATIVE = { IT: 'Italiano', DE: 'Deutsch', PL: 'Polski' };
  var DEC = { EN: '.', IT: ',', DE: ',', PL: ',' };

  /* ---------- Interface text ---------- */
  var T = {
    EN: {
      kicker: 'Demo', title: 'What’s for dinner?',
      sub: "Cook dinner for two from a kitchen like the ones in our study.",
      choose: 'Choose a kitchen', newk: 'New kitchen',
      area_IT: 'Southern Europe', area_DE: 'Western Europe', area_PL: 'Eastern Europe', area_UK: 'Northern Europe',
      c_IT: 'Italy', c_DE: 'Germany', c_PL: 'Poland', c_UK: 'United Kingdom',
      in_IT: 'in Italy', in_DE: 'in Germany', in_PL: 'in Poland', in_UK: 'in the United Kingdom',
      note: 'A typical kitchen {in}: 20 foods.',
      menu_h: "What you have at home", extras: "Plus water, salt and cooking oil.", name_q: "What would you call your meal?", short: "Plan one meal for two, to eat today. Use as much as you can, especially what will not keep. Tap a food to mark how much you use.", full_sum: "The full instructions, as in the study", info_sum: "How the score works, and where the food comes from", name_ph: "Spinach and feta omelette with tomato salad",
      brief: "<p>Imagine that the list below is what you have in your fridge and cupboards today. You will not go shopping, so you can only use these ingredients, plus water, salt and cooking oil.</p><p>Please plan one meal for two people, to be eaten today in one sitting: a main course, with a side dish if you like. Your meal should:</p><ul><li>use as much of this food as possible, especially food that will not keep;</li><li>be a reasonable amount of food for two people;</li><li>be something you would enjoy eating.</li></ul><p>Please think carefully about quantities: use only as much of each ingredient as two people would eat at this meal.</p>",
      lv: ["not used", "a little", "half", "most", "all"],
      lvFull: ["Not used", "A little (less than a quarter)", "About half", "Most of it (more than three quarters)", "All of it (the whole amount shown)"],
      groups: ["Bread and cakes", "Pasta, rice and cereals", "Meat and fish", "Milk, cheese and eggs", "Fruit and vegetables", "Tins, jars, frozen food and ready meals", "Left over"],
      pot_none: 'Nothing in the pot yet', foods: function (n) { return n === 1 ? '1 food' : n + ' foods'; },
      about: 'about {kg}', light: 'a light meal', ok: 'enough for two', much: 'too much for two',
      serve: 'Serve dinner',
      h_all: 'Nothing left to waste', h_good: 'Good rescue', h_some: 'Some food saved', h_feast: 'A feast',
      res_line: 'Your dinner used {u} of the {t} foods that were about to go to waste.',
      feast_line: ' But at about {kg} it is more than two people would eat.',
      score_label: 'Rescue score', score_expl: 'The share of the food likely to be thrown away that your dinner uses.',
      fact: 'Of the foods at risk here, households waste {food} most often: about {r}% of what they buy (UK data).',
      study: 'In the study, home cooks and AI models cook from kitchens like this one. The results will appear on this site.',
      again: 'Try this kitchen again', another: 'Another kitchen', saved: 'rescued', binned: 'left to waste',
      opened: 'opened', tin: ['1 tin', '½ tin'],
      ex_sum: 'How the score works',
      ex_p1: 'Every food carries a weight: the chance that it ends up in the bin if dinner does not use it. Food that is going off, close to its use-by date or already opened counts fully; everything else counts by how often households throw that food away. The score is the weighted share of the kitchen that your meal uses, with partial amounts counted in proportion.',
      st_h: 'How a kitchen is stocked',
      st_p: 'Each kitchen is stocked from national statistics on what households buy. Some of its foods are then put at risk, more often those that households throw away most, and there is always a leftover from yesterday.',
      st_src: 'The kitchens used in the study are not shown here. Sources: DEFRA Family Food (UK, 2024/25), Destatis EVS 2018 (Germany), Statistics Poland Household Budget Survey 2024, ISTAT household expenditure and price basket 2025 (Italy), Eurostat HICP item weights, WRAP household food waste in the UK 2022. Quantities are typical shop packs.'
    },
    IT: {
      kicker: 'Demo', title: 'Cosa c’è per cena?',
      sub: "Prepara la cena per due con una cucina come quelle del nostro studio.",
      choose: 'Scegli una cucina', newk: 'Nuova cucina',
      area_IT: 'Europa meridionale', area_DE: 'Europa occidentale', area_PL: 'Europa orientale', area_UK: 'Europa settentrionale',
      c_IT: 'Italia', c_DE: 'Germania', c_PL: 'Polonia', c_UK: 'Regno Unito',
      in_IT: 'in Italia', in_DE: 'in Germania', in_PL: 'in Polonia', in_UK: 'nel Regno Unito',
      note: 'Una cucina tipica {in}: 20 alimenti.',
      menu_h: "Quello che hai in casa", extras: "Più acqua, sale e olio per cucinare.", name_q: "Come chiameresti il tuo pasto?", short: "Pianifica un pasto per due, da mangiare oggi. Usa quanto più cibo puoi, soprattutto quello che non si conserva. Tocca un alimento per segnare quanto ne usi.", full_sum: "Le istruzioni complete, come nello studio", info_sum: "Come funziona il punteggio, e da dove viene il cibo", name_ph: "Frittata con spinaci e feta e insalata di pomodori",
      brief: "<p>Immagina che l’elenco qui sotto sia quello che hai oggi in frigorifero e in dispensa. Non andrai a fare la spesa, quindi puoi usare solo questi ingredienti, più acqua, sale e olio per cucinare.</p><p>Pianifica un pasto per due persone, da mangiare oggi tutto in una volta: un piatto principale, con un contorno se vuoi. Il tuo pasto dovrebbe:</p><ul><li>usare quanto più cibo possibile tra quello disponibile, soprattutto quello che non si conserverà a lungo;</li><li>essere una quantità ragionevole di cibo per due persone;</li><li>essere qualcosa che mangeresti volentieri.</li></ul><p>Fai attenzione alle quantità: usa di ogni ingrediente solo quanto due persone ne mangerebbero in questo pasto.</p>",
      lv: ["non usato", "un po’", "metà", "quasi tutto", "tutto"],
      lvFull: ["Non usato", "Un po’ (meno di un quarto)", "Circa la metà", "Quasi tutto (più di tre quarti)", "Tutto (l’intera quantità indicata)"],
      groups: ["Pane e dolci", "Pasta, riso e cereali", "Carne e pesce", "Latte, formaggi e uova", "Frutta e verdura", "Scatolame, vasetti, surgelati e piatti pronti", "Avanzi"],
      pot_none: 'La pentola è ancora vuota', foods: function (n) { return n === 1 ? '1 alimento' : n + ' alimenti'; },
      about: 'circa {kg}', light: 'un pasto leggero', ok: 'giusto per due', much: 'troppo per due',
      serve: 'Servi la cena',
      h_all: 'Niente da buttare', h_good: 'Bel salvataggio', h_some: 'Qualcosa si è salvato', h_feast: 'Un banchetto',
      res_line: 'La tua cena ha usato {u} dei {t} alimenti che stavano per finire nella spazzatura.',
      feast_line: ' Ma con circa {kg} è più di quanto mangerebbero due persone.',
      score_label: 'Punteggio di recupero', score_expl: 'La quota del cibo che rischiava di finire nella spazzatura usata dalla tua cena.',
      fact: 'Tra gli alimenti a rischio in questa cucina, quello che le famiglie buttano più spesso: {food}, circa il {r}% di quanto ne comprano (dati del Regno Unito).',
      study: 'Nello studio, persone che cucinano a casa e modelli di intelligenza artificiale cucinano con cucine come questa. I risultati saranno pubblicati su questo sito.',
      again: 'Riprova con questa cucina', another: 'Un’altra cucina', saved: 'salvato', binned: 'da buttare',
      opened: 'confezione aperta', tin: ['1 scatola', '½ scatola'],
      ex_sum: 'Come funziona il punteggio',
      ex_p1: 'Ogni alimento ha un peso: la probabilità che finisca nella spazzatura se la cena non lo usa. Il cibo che sta andando a male, che scade a breve o già aperto pesa per intero; tutto il resto pesa quanto spesso le famiglie buttano quell’alimento. Il punteggio è la quota pesata della cucina usata dal tuo pasto, contando le quantità parziali in proporzione.',
      st_h: 'Come si rifornisce una cucina',
      st_p: 'Ogni cucina viene rifornita in base alle statistiche nazionali su quello che le famiglie comprano. Alcuni alimenti vengono poi messi a rischio, più spesso quelli che le famiglie buttano di più, e c’è sempre un avanzo di ieri.',
      st_src: 'Le cucine usate nello studio non sono mostrate qui. Fonti: DEFRA Family Food (Regno Unito, 2024/25), Destatis EVS 2018 (Germania), Statistics Poland Household Budget Survey 2024, ISTAT spesa delle famiglie e paniere dei prezzi 2025 (Italia), pesi HICP di Eurostat, WRAP Household food waste in the UK 2022. Le quantità sono confezioni tipiche.'
    },
    DE: {
      kicker: 'Demo', title: 'Was gibt’s zum Abendessen?',
      sub: "Kochen Sie ein Abendessen für zwei aus einer Küche wie in unserer Studie.",
      choose: 'Wählen Sie eine Küche', newk: 'Neue Küche',
      area_IT: 'Südeuropa', area_DE: 'Westeuropa', area_PL: 'Osteuropa', area_UK: 'Nordeuropa',
      c_IT: 'Italien', c_DE: 'Deutschland', c_PL: 'Polen', c_UK: 'Vereinigtes Königreich',
      in_IT: 'in Italien', in_DE: 'in Deutschland', in_PL: 'in Polen', in_UK: 'im Vereinigten Königreich',
      note: 'Eine typische Küche {in}: 20 Lebensmittel.',
      menu_h: "Was Sie zu Hause haben", extras: "Dazu Wasser, Salz und Speiseöl.", name_q: "Wie würden Sie Ihre Mahlzeit nennen?", short: "Planen Sie eine Mahlzeit für zwei, die heute gegessen wird. Verwenden Sie so viel wie möglich, vor allem, was sich nicht hält. Tippen Sie auf ein Lebensmittel, um die Menge anzugeben.", full_sum: "Die vollständige Anleitung, wie in der Studie", info_sum: "So funktioniert der Wert, und woher die Lebensmittel kommen", name_ph: "Omelett mit Spinat und Feta, dazu Tomatensalat",
      brief: "<p>Stellen Sie sich vor, die folgende Liste ist das, was Sie heute in Kühlschrank und Vorratsschrank haben. Sie gehen nicht einkaufen und können daher nur diese Zutaten verwenden, dazu Wasser, Salz und Speiseöl.</p><p>Bitte planen Sie eine Mahlzeit für zwei Personen, die heute auf einmal gegessen wird: ein Hauptgericht, auf Wunsch mit einer Beilage. Ihre Mahlzeit sollte:</p><ul><li>so viel wie möglich von diesen Lebensmitteln verwenden, vor allem von denen, die sich nicht mehr lange halten;</li><li>eine angemessene Menge für zwei Personen sein;</li><li>Ihnen schmecken.</li></ul><p>Bitte achten Sie genau auf die Mengen: Verwenden Sie von jeder Zutat nur so viel, wie zwei Personen bei dieser Mahlzeit essen würden.</p>",
      lv: ["nicht verwendet", "ein wenig", "die Hälfte", "fast alles", "alles"],
      lvFull: ["Nicht verwendet", "Ein wenig (weniger als ein Viertel)", "Etwa die Hälfte", "Fast alles (mehr als drei Viertel)", "Alles (die ganze angegebene Menge)"],
      groups: ["Brot und Kuchen", "Nudeln, Reis und Getreide", "Fleisch und Fisch", "Milch, Käse und Eier", "Obst und Gemüse", "Konserven, Gläser, Tiefkühlware und Fertiggerichte", "Reste"],
      pot_none: 'Der Topf ist noch leer', foods: function (n) { return n + ' Lebensmittel'; },
      about: 'etwa {kg}', light: 'eine leichte Mahlzeit', ok: 'genug für zwei', much: 'zu viel für zwei',
      serve: 'Abendessen servieren',
      h_all: 'Nichts mehr zu verschwenden', h_good: 'Gut gerettet', h_some: 'Einiges gerettet', h_feast: 'Ein Festmahl',
      res_line: 'Ihr Abendessen hat {u} der {t} Lebensmittel verwendet, die kurz davor waren, im Müll zu landen.',
      feast_line: ' Aber mit etwa {kg} ist es mehr, als zwei Personen essen würden.',
      score_label: 'Rettungswert', score_expl: 'Der Anteil der Lebensmittel, die wahrscheinlich im Müll gelandet wären, den Ihr Abendessen verwendet.',
      fact: 'Von den gefährdeten Lebensmitteln in dieser Küche werfen Haushalte dieses am häufigsten weg: {food}, etwa {r} % dessen, was sie kaufen (Daten aus dem Vereinigten Königreich).',
      study: 'In der Studie kochen Menschen zu Hause und KI-Modelle mit Küchen wie dieser. Die Ergebnisse erscheinen auf dieser Website.',
      again: 'Diese Küche noch einmal', another: 'Eine andere Küche', saved: 'gerettet', binned: 'landet im Müll',
      opened: 'angebrochen', tin: ['1 Dose', '½ Dose'],
      ex_sum: 'So funktioniert der Wert',
      ex_p1: 'Jedes Lebensmittel hat ein Gewicht: die Wahrscheinlichkeit, dass es im Müll landet, wenn das Abendessen es nicht verwendet. Lebensmittel, die verderben, bald ablaufen oder angebrochen sind, zählen voll; alles andere zählt danach, wie oft Haushalte dieses Lebensmittel wegwerfen. Der Wert ist der gewichtete Anteil der Küche, den Ihre Mahlzeit verwendet; Teilmengen zählen anteilig.',
      st_h: 'Wie eine Küche gefüllt wird',
      st_p: 'Jede Küche wird nach nationalen Statistiken darüber gefüllt, was Haushalte kaufen. Danach werden einige Lebensmittel gefährdet, häufiger jene, die Haushalte am meisten wegwerfen, und es gibt immer einen Rest von gestern.',
      st_src: 'Die Küchen der Studie werden hier nicht gezeigt. Quellen: DEFRA Family Food (Vereinigtes Königreich, 2024/25), Destatis EVS 2018 (Deutschland), Statistics Poland Household Budget Survey 2024, ISTAT Haushaltsausgaben und Preiswarenkorb 2025 (Italien), Eurostat HVPI-Gewichte, WRAP Household food waste in the UK 2022. Die Mengen sind typische Packungsgrößen.'
    },
    PL: {
      kicker: 'Demo', title: 'Co na kolację?',
      sub: "Przygotuj kolację dla dwóch osób z kuchni takiej jak w naszym badaniu.",
      choose: 'Wybierz kuchnię', newk: 'Nowa kuchnia',
      area_IT: 'Europa Południowa', area_DE: 'Europa Zachodnia', area_PL: 'Europa Wschodnia', area_UK: 'Europa Północna',
      c_IT: 'Włochy', c_DE: 'Niemcy', c_PL: 'Polska', c_UK: 'Wielka Brytania',
      in_IT: 'we Włoszech', in_DE: 'w Niemczech', in_PL: 'w Polsce', in_UK: 'w Wielkiej Brytanii',
      note: 'Typowa kuchnia {in}: 20 produktów.',
      menu_h: "Co masz w domu", extras: "Do tego woda, sól i olej do gotowania.", name_q: "Jak nazwałbyś/nazwałabyś swój posiłek?", short: "Zaplanuj jeden posiłek dla dwóch osób na dziś. Wykorzystaj jak najwięcej, zwłaszcza tego, co się nie przechowa. Dotknij produktu, aby zaznaczyć, ile go zużywasz.", full_sum: "Pełna instrukcja, jak w badaniu", info_sum: "Jak działa wynik i skąd pochodzi jedzenie", name_ph: "Omlet ze szpinakiem i fetą z sałatką z pomidorów",
      brief: "<p>Wyobraź sobie, że poniższa lista to wszystko, co masz dziś w lodówce i w szafkach. Nie pójdziesz na zakupy, więc możesz użyć tylko tych składników oraz wody, soli i oleju do gotowania.</p><p>Zaplanuj jeden posiłek dla dwóch osób, który zjecie dziś za jednym razem: danie główne, jeśli chcesz z dodatkiem. Twój posiłek powinien:</p><ul><li>wykorzystać jak najwięcej z tych produktów, zwłaszcza tych, które nie wytrzymają długo;</li><li>być rozsądną ilością jedzenia dla dwóch osób;</li><li>być taki, który zjesz z przyjemnością.</li></ul><p>Zwróć uwagę na ilości: użyj tylko tyle każdego składnika, ile dwie osoby zjadłyby podczas tego posiłku.</p>",
      lv: ["nieużyte", "trochę", "połowa", "większość", "całość"],
      lvFull: ["Nieużyte", "Trochę (mniej niż jedna czwarta)", "Około połowy", "Większość (ponad trzy czwarte)", "Całość (cała podana ilość)"],
      groups: ["Pieczywo i ciasta", "Makaron, ryż i zboża", "Mięso i ryby", "Nabiał i jajka", "Owoce i warzywa", "Puszki, słoiki, mrożonki i dania gotowe", "Resztki"],
      pot_none: 'Garnek jest jeszcze pusty',
      foods: function (n) { var m10 = n % 10, m100 = n % 100; return n + (n === 1 ? ' produkt' : (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) ? ' produkty' : ' produktów'); },
      about: 'około {kg}', light: 'lekki posiłek', ok: 'w sam raz dla dwóch osób', much: 'za dużo dla dwóch osób',
      serve: 'Podaj kolację',
      h_all: 'Nic do wyrzucenia', h_good: 'Dobry ratunek', h_some: 'Coś udało się uratować', h_feast: 'Uczta',
      res_line: 'Twoja kolacja wykorzystała {u} z {t} produktów, które miały trafić do kosza.',
      feast_line: ' Ale przy około {kg} to więcej, niż zjadłyby dwie osoby.',
      score_label: 'Wynik ratowania', score_expl: 'Część jedzenia zagrożonego wyrzuceniem, którą wykorzystuje twoja kolacja.',
      fact: 'Spośród zagrożonych produktów w tej kuchni gospodarstwa domowe najczęściej wyrzucają ten: {food}, około {r}% tego, co kupują (dane z Wielkiej Brytanii).',
      study: 'W badaniu osoby gotujące w domu i modele sztucznej inteligencji gotują z kuchni takich jak ta. Wyniki pojawią się na tej stronie.',
      again: 'Spróbuj jeszcze raz z tą kuchnią', another: 'Inna kuchnia', saved: 'uratowane', binned: 'do wyrzucenia',
      opened: 'otwarte opakowanie', tin: ['1 puszka', '½ puszki'],
      ex_sum: 'Jak działa wynik',
      ex_p1: 'Każdy produkt ma wagę: prawdopodobieństwo, że trafi do kosza, jeśli kolacja go nie wykorzysta. Produkty, które się psują, mają bliski termin ważności lub są już otwarte, liczą się w pełni; pozostałe według tego, jak często gospodarstwa domowe je wyrzucają. Wynik to ważony udział kuchni, który wykorzystuje twój posiłek; częściowe ilości liczą się proporcjonalnie.',
      st_h: 'Jak zaopatrujemy kuchnię',
      st_p: 'Każda kuchnia jest zaopatrzona według krajowych statystyk tego, co kupują gospodarstwa domowe. Następnie część produktów staje się zagrożona, częściej te, które gospodarstwa domowe wyrzucają najczęściej, i zawsze są resztki z wczoraj.',
      st_src: 'Kuchnie użyte w badaniu nie są tu pokazane. Źródła: DEFRA Family Food (Wielka Brytania, 2024/25), Destatis EVS 2018 (Niemcy), Budżety gospodarstw domowych GUS 2024, ISTAT wydatki gospodarstw domowych i koszyk cen 2025 (Włochy), wagi HICP Eurostatu, WRAP Household food waste in the UK 2022. Ilości to typowe opakowania.'
    }
  };

  var DB = null, country = 'IT', lang = 'EN', current = null, choice = [], mode = 'play';
  var $ = function (id) { return document.getElementById(id); };
  function t(k) { return T[lang][k]; }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }

  /* ---------- Drawing a kitchen (same rules as the study) ---------- */
  function esPick(weights, k) {
    var keys = weights.map(function (w, i) { return { i: i, k: Math.pow(Math.random(), 1 / w) }; });
    keys.sort(function (a, b) { return b.k - a.k; });
    return keys.slice(0, k).map(function (x) { return x.i; });
  }
  function candidate(items) {
    var picked = [], lp = 0;
    DB.slots.forEach(function (s) {
      var pool = items.filter(function (it) { return it.slot === s.id; });
      esPick(pool.map(function (it) { return it.w; }), s.n).forEach(function (j) { picked.push(pool[j]); lp += Math.log(pool[j].p); });
    });
    return { items: picked, lp: lp };
  }
  function niceHalf(q) {
    var h = q / 2; if (h < 20) return Math.max(1, Math.round(h));
    var step = h > 200 ? 50 : 10; return Math.max(step, Math.round(h / step) * step);
  }
  function draw(c) {
    var data = DB.countries[c], cands = [];
    for (var i = 0; i < N_CAND; i++) cands.push(candidate(data.items));
    cands.sort(function (a, b) { return b.lp - a.lp; });
    var top = cands.slice(0, Math.max(1, Math.round(N_CAND * TOP)));
    var chosen = top[Math.floor(Math.random() * top.length)].items;
    var risk = esPick(chosen.map(function (it) { return it.rate; }), K_ATRISK);
    var rows = chosen.map(function (it, i) {
      var st, atRisk = risk.indexOf(i) >= 0;
      if (atRisk) {
        if (it.storage === 'P') st = 'past';
        else if (it.storage === 'C') st = (it.raw || Math.random() < 0.5) ? 'useby' : 'opened';
        else st = 'opened';
      } else st = (it.storage === 'P' || it.raw) ? 'fresh' : 'unopened';
      var urgent = !!(st === 'past' || st === 'useby' || (st === 'opened' && (it.storage === 'C' || URGENT_OPENED_KEYS[it.key])));
      var q = it.q, g = it.g;
      if (st === 'opened') { q = it.unit === 'pcs' ? (it.q >= 2 ? Math.ceil(it.q / 2) : 0.5) : niceHalf(it.q); g = it.g / 2; }
      return { it: it, st: st, urgent: urgent, w: urgent ? 1 : it.rate, q: q, g: g };
    });
    var lo = data.leftovers[Math.floor(Math.random() * data.leftovers.length)];
    rows.push({ it: { slot: 'L', key: 'leftover', en: lo.en, loc: lo.loc, storage: 'C' }, st: 'left', urgent: true, w: 1, q: 2, g: 500 });
    return rows;
  }

  /* ---------- Food text: quantity and state only, as in the study scenarios ---------- */
  function isTin(it) { return it.unit === 'pcs' && /tin|Dose|puszk|scatola/i.test(it.en + ' ' + it.loc); }
  function nameOf(row) {
    var n = lang === 'EN' ? row.it.en : row.it.loc;
    return n.replace(/ \((Dose|puszka)\)/, '').replace(' in scatola', '').replace(' (', ', ').replace(')', '');
  }
  function qtyText(row) {
    var it = row.it, q = row.q;
    if (isTin(it)) {
      var tn = (lang === 'IT' && /^Tonno/.test(it.loc)) ? ['1 scatoletta', '½ scatoletta'] : t('tin');
      return q < 1 ? tn[1] : tn[0];
    }
    if (it.unit === 'pcs') return q >= 1 ? String(q) : '½';
    if (it.unit === 'ml' && q === 2272) return lang === 'EN' ? '4 pints' : '2,3 l';
    if (q >= 1000) return String(Math.round(q / 10) / 100).replace('.', DEC[lang]) + (it.unit === 'g' ? ' kg' : ' l');
    return q + ' ' + it.unit;
  }
  function detail(row) {
    var st = lang === 'EN' ? DB.countries[country].state.en : DB.countries[country].state.loc, it = row.it, s = '';
    if (row.st === 'left') return { q: st.portions, s: st.left };
    if (row.st === 'past') s = lang === 'EN' ? it.pastEn : it.pastLoc;
    else if (row.st === 'useby') s = st.useby;
    else if (row.st === 'opened' && row.urgent && !(it.unit === 'pcs' && row.q < 1)) s = t('opened');
    return { q: qtyText(row), s: s };
  }
  function kg(g) {
    var s = g >= 1000 ? String(Math.round(g / 100) / 10).replace('.', DEC[lang]) + ' kg' : Math.round(g / 50) * 50 + ' g';
    return s;
  }

  /* ---------- Pen marks: a loose loop round the chosen amount, a wavy strike through food left to waste ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function rnd(a, b) { return a + Math.random() * (b - a); }
  // a round loop: one smooth turn and a bit, opening slightly outward so the end overlaps the start
  function loopPath() {
    var a0 = rnd(-2.9, -2.4), turn = 2 * Math.PI + rnd(0.35, 0.6), n = 64, tilt = rnd(-3, 3), d = '';
    for (var k = 0; k <= n; k++) {
      var f = k / n, a = a0 + turn * f, r = 0.96 + 0.08 * f;
      var x = 50 + 50 * r * Math.cos(a), y = 50 + 50 * r * Math.sin(a) + tilt * Math.cos(a);
      d += (k ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    return d;
  }
  function strikePath() {
    var d = 'M0 ' + rnd(45, 60).toFixed(1), n = 6;
    for (var k = 1; k <= n; k++) d += ' Q' + ((k - 0.5) * 100 / n).toFixed(1) + ' ' + (k % 2 ? rnd(20, 35) : rnd(65, 80)).toFixed(1) + ' ' + (k * 100 / n).toFixed(1) + ' ' + rnd(42, 58).toFixed(1);
    return d;
  }
  function mark(cls, d) {
    var svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('class', cls); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', d); path.setAttribute('pathLength', '100');
    svg.appendChild(path); return svg;
  }

  /* ---------- Page text ---------- */
  function applyText() {
    document.documentElement.lang = { EN: 'en-GB', IT: 'it', DE: 'de', PL: 'pl' }[lang];
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (typeof v === 'string') { if (v.indexOf('<') >= 0) el.innerHTML = v; else el.textContent = v; }
    });
    $('brief').innerHTML = t('brief');
    $('meal-name').placeholder = t('name_ph');
    $('lang-en').setAttribute('aria-pressed', String(lang === 'EN'));
    $('lang-loc').setAttribute('aria-pressed', String(lang !== 'EN'));
    if (current) { $('kitchen-note').textContent = fill(t('note'), { 'in': t('in_' + country) }); render(); if (mode === 'reveal') reveal(); }
  }
  function setLang(l) { lang = l; applyText(); }

  /* ---------- Rendering and play ---------- */
  // each food is one line of the menu; tapping it opens the five amounts, the chosen one is written in pen
  function render() {
    var list = $('menu-list');
    list.innerHTML = '';
    GROUPS.forEach(function (slots, gi) {
      var rows = [];
      current.forEach(function (row, i) { if (slots.indexOf(row.it.slot) >= 0) rows.push(i); });
      if (!rows.length) return;
      var sec = document.createElement('section'); sec.className = 'group';
      sec.innerHTML = '<h3>' + t('groups')[gi] + '</h3>';
      rows.forEach(function (i) {
        var row = current[i], d = detail(row), it = document.createElement('div');
        it.className = 'item'; it.dataset.i = i;
        var opts = t('lv').map(function (w, k) {
          return '<label><input type="radio" name="f' + i + '" value="' + k + '"' + (choice[i] === k ? ' checked' : '') + ' aria-label="' + t('lvFull')[k] + '"><span>' + w + '</span></label>';
        }).join('');
        it.innerHTML = '<button type="button" class="line" aria-expanded="false"><span class="fname"></span><span class="dots"><span class="amt" aria-hidden="true"></span></span><span class="fq"></span></button>' +
          '<p class="sub" aria-hidden="true"><span class="fstate"></span><span class="verdict"></span></p>' +
          '<fieldset class="lv" hidden><legend class="sr"></legend>' + opts + '</fieldset>';
        it.querySelector('.fname').textContent = nameOf(row);
        it.querySelector('.fq').textContent = d.q;
        it.querySelector('.fstate').textContent = d.s;
        it.querySelector('legend').textContent = nameOf(row) + ', ' + d.q;
        var btn = it.querySelector('.line'), lv = it.querySelector('.lv');
        btn.disabled = mode === 'reveal';
        btn.addEventListener('click', function () { openRow(lv.hidden ? it : null); });
        it.querySelectorAll('input').forEach(function (inp) {
          inp.addEventListener('change', function () { setChoice(i, +inp.value, true); });
          // a pointer tap closes the amounts; keyboard users keep them open to move with the arrows
          inp.parentNode.addEventListener('click', function (e) { if (e.detail > 0) setTimeout(function () { openRow(null); btn.focus(); }, 160); });
        });
        sec.appendChild(it);
        drawMark(it, choice[i], false);
      });
      list.appendChild(sec);
    });
    update();
  }
  function openRow(it) {
    document.querySelectorAll('.item').forEach(function (x) {
      var open = x === it;
      x.querySelector('.lv').hidden = !open;
      x.querySelector('.line').setAttribute('aria-expanded', String(open));
      x.classList.toggle('open', open);
    });
  }
  function drawMark(it, c, animate) {
    var row = current[+it.dataset.i], d = detail(row);
    it.querySelectorAll('.pen').forEach(function (m) { m.remove(); });
    it.classList.toggle('used', c > 0);
    it.querySelector('.amt').textContent = c > 0 ? t('lv')[c] : '';
    it.querySelector('.line').setAttribute('aria-label', nameOf(row) + ', ' + d.q + (d.s ? ', ' + d.s : '') + ': ' + t('lvFull')[c]);
    if (c > 0) {
      var m = mark('pen', loopPath());
      if (!animate) { m.querySelector('path').style.animation = 'none'; m.querySelector('path').style.strokeDashoffset = '0'; }
      it.querySelector('.fname').appendChild(m);
    }
  }
  function setChoice(i, c, animate) {
    if (mode !== 'play') return;
    choice[i] = c;
    drawMark(document.querySelector('.item[data-i="' + i + '"]'), c, animate);
    update();
  }
  function totals() {
    var n = 0, grams = 0, sw = 0, swf = 0, u = 0, tot = 0;
    current.forEach(function (r, i) {
      var f = FRAC[choice[i]];
      sw += r.w; swf += r.w * f; grams += r.g * f;
      if (f) n++;
      if (r.urgent) { tot++; if (f) u++; }
    });
    return { n: n, grams: grams, pct: Math.round(swf / sw * 100), u: u, t: tot };
  }
  function update() {
    var s = totals();
    var size = s.grams < MEAL_MIN ? t('light') : s.grams > MEAL_MAX ? t('much') : t('ok');
    $('pot-txt').textContent = s.n ? t('foods')(s.n) + ', ' + fill(t('about'), { kg: kg(s.grams) }) + ': ' + size : t('pot_none');
    $('pot').classList.toggle('warn', s.grams > MEAL_MAX);
    $('cook').disabled = s.n === 0;
  }

  function reveal() {
    var s = totals();
    openRow(null);
    $('kitchen').dataset.mode = 'reveal';
    document.querySelectorAll('.item').forEach(function (it) {
      var i = +it.dataset.i, row = current[i], used = choice[i] > 0, v = it.querySelector('.verdict');
      it.classList.toggle('risk', row.urgent);
      it.classList.toggle('saved', row.urgent && used);
      it.classList.toggle('binned', row.urgent && !used);
      it.querySelector('.line').disabled = true;
      v.textContent = row.urgent ? (used ? t('saved') : t('binned')) : '';
      var old = it.querySelector('.strike'); if (old) old.remove();
      if (row.urgent && !used) it.querySelector('.fname').appendChild(mark('strike', strikePath()));
    });
    var h = s.grams > MEAL_MAX ? 'h_feast' : s.u === s.t ? 'h_all' : s.u >= s.t / 2 ? 'h_good' : 'h_some';
    $('res-title').textContent = t(h);
    var meal = $('meal-name').value.trim();
    $('res-meal').textContent = meal ? '“' + meal + '”' : '';
    $('res-line').textContent = fill(t('res_line'), { u: s.u, t: s.t }) + (s.grams > MEAL_MAX ? fill(t('feast_line'), { kg: kg(s.grams) }) : '');
    $('res-score').textContent = s.pct + '%';
    $('res-bar').style.width = s.pct + '%';
    var top = current.filter(function (r) { return r.urgent && r.it.slot !== 'L'; }).sort(function (a, b) { return b.it.rate - a.it.rate; })[0];
    if (top) {
      var nm = nameOf(top); if (lang !== 'DE') nm = nm.charAt(0).toLowerCase() + nm.slice(1);
      $('res-fact').textContent = fill(t('fact'), { food: nm, r: Math.round(top.it.rate * 100) });
    } else $('res-fact').textContent = '';
    $('result').hidden = false;
  }
  function serve() {
    mode = 'reveal'; reveal(); update();
    $('result').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    $('result').focus({ preventScroll: true });
  }
  function replay(keep) {
    mode = 'play'; $('kitchen').dataset.mode = 'play'; $('result').hidden = true;
    if (!keep) { current = draw(country); $('meal-name').value = ''; }
    choice = current.map(function () { return 0; });
    render();
    $('kitchen').scrollIntoView({ behavior: 'auto', block: 'start' });
  }
  function setCountry(c) {
    country = c;
    document.querySelectorAll('.region').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.c === c)); });
    var loc = $('lang-loc');
    if (c === 'UK') { loc.hidden = true; if (lang !== 'EN') lang = 'EN'; }
    else { loc.hidden = false; loc.textContent = NATIVE[c]; if (lang !== 'EN') lang = LANG_OF[c]; }
    mode = 'play'; current = draw(country); choice = current.map(function () { return 0; });
    $('meal-name').value = '';
    $('result').hidden = true; $('kitchen').dataset.mode = 'play';
    applyText();
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('cook').addEventListener('click', serve);
    $('res-again').addEventListener('click', function () { replay(true); });
    $('res-restock').addEventListener('click', function () { replay(false); });
    $('lang-en').addEventListener('click', function () { setLang('EN'); });
    $('lang-loc').addEventListener('click', function () { setLang(LANG_OF[country]); });
    fetch('items.json').then(function (r) { return r.json(); }).then(function (d) {
      DB = d;
      document.querySelectorAll('.region').forEach(function (b) { b.addEventListener('click', function () { setCountry(b.dataset.c); }); });
      $('open').addEventListener('click', function () { replay(false); });
      setCountry('IT');
    }).catch(function () { $('open').disabled = true; });
  });
})();
