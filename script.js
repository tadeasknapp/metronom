/*
// ====================================
// 1. ZÁKLADNÍ NASTAVENÍ
// ====================================
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// Reference na HTML prvky
const bpmSlider = document.getElementById("bpm-slider");
const bpmDisplay = document.getElementById("bpm-display");
const startStopBtn = document.getElementById("start-stop-btn");
const beatsPerMeasureSelect = document.getElementById("beats-per-measure");
const currentBeatDisplay = document.getElementById("current-beat");
const accentToggle = document.getElementById("accent-toggle");
const soundSelector = document.getElementById("sound-selector");

// Stavové proměnné
let isRunning = false;
let intervalID = null; 
let beatCount = 0; 
let beatsPerMeasure = 4; 
let accentEnabled = true; 
let selectedSound = 'default_click';

// ====================================
// 2. POKROČILÝ ZVUKOVÝ GENERÁTOR
// ====================================
// Pomocná funkce: Vytvoření šumu (pro činel)
function createNoiseBuffer() {
    const bufferSize = audioContext.sampleRate * 2; 
    const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}
const noiseBuffer = createNoiseBuffer(); 

// --- JEDNOTLIVÉ NÁSTROJE ---

// 1. Obyčejný klik
function playStandardClick(time, isAccent = false) {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    osc.frequency.value = isAccent ? 880 : 440;
    osc.type = 'sine';
    
    gain.gain.setValueAtTime(isAccent ? 1.0 : 0.6, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(time);
    osc.stop(time + 0.1);
}

// 2. Buben (Kick)
function playKick(time) {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    osc.frequency.setValueAtTime(150, time); 
    osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5); 
    osc.type = 'sine';

    gain.gain.setValueAtTime(1.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);

    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(time);
    osc.stop(time + 0.5);
}

// 3. Hi-Hat (Činel)
function playHiHat(time) {
    const source = audioContext.createBufferSource();
    const gain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();

    source.buffer = noiseBuffer;
    filter.type = 'highpass';
    filter.frequency.value = 5000; 

    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);
    source.start(time);
    source.stop(time + 0.1);
}


// 5. Triangl (NOVÝ ZVUK)
function playTriangle(time) {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    // Velmi vysoká frekvence pro cinknutí
    osc.frequency.setValueAtTime(3000, time); 
    osc.type = 'triangle'; // Tvar vlny "triangle" zní kovověji

    // Triangl má dlouhý dozvuk, takže tlumíme pomaleji (0.8s)
    gain.gain.setValueAtTime(0.5, time); // Nižší hlasitost, protože vysoké tóny řežou do uší
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.8); 

    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(time);
    osc.stop(time + 0.8);
}

// ====================================
// 3. HLAVNÍ FUNKCE PŘEHRÁVÁNÍ
// ====================================

function playClick(isAccent) {
    const now = audioContext.currentTime;

    if (isAccent) {
        // Hrajeme vybraný zvuk
        switch (selectedSound) {
            case 'kick_drum':
                playKick(now);
                break;
            case 'hi_hat':
                playHiHat(now);
                break;
            case 'triangle': // ZMĚNA NA TRIANGL
                playTriangle(now);
                break;
            default:
                playStandardClick(now, true);
                break;
        }
    } else {
        // Běžný klik (tikání)
        playStandardClick(now, false);
    }
}


// ====================================
// 4. LOGIKA APLIKACE
// ====================================

function handleBeat() {
    beatCount++;
    beatsPerMeasure = parseInt(beatsPerMeasureSelect.value);

    if (beatCount > beatsPerMeasure) {
        beatCount = 1; 
    }
    
    currentBeatDisplay.textContent = beatCount;
    
    const isAccentBeat = (beatCount === 1 && accentEnabled);

    playClick(isAccentBeat); 
}

function startClicking() {
    const bpm = parseInt(bpmSlider.value); 
    const intervalTime = 60000 / bpm; 
    intervalID = setInterval(handleBeat, intervalTime); 
}

startStopBtn.addEventListener('click', handleStartStopClick);

function handleStartStopClick() {
    if (isRunning === false) { 
        // START
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }

        isRunning = true; 
        startStopBtn.textContent = "Zastavit"; 
        startStopBtn.style.backgroundColor = "#ff3030ff"; 
        startStopBtn.style.color = "#fff";

        beatCount = 0; 
        handleBeat(); 
        startClicking(); 

    } else {
        // STOP
        isRunning = false;
        startStopBtn.textContent = "Spustit";
        startStopBtn.style.backgroundColor = "#50fa7b"; 
        startStopBtn.style.color = "#282a36";
        
        clearInterval(intervalID);
        currentBeatDisplay.textContent = 1;
        beatCount = 0;
    }
}

// LISTENERY
bpmSlider.addEventListener('input', function() {
    bpmDisplay.textContent = bpmSlider.value;
    if (isRunning) {
        clearInterval(intervalID); 
        startClicking(); 
    }
});

beatsPerMeasureSelect.addEventListener('change', function() {
    beatsPerMeasure = parseInt(beatsPerMeasureSelect.value);
    beatCount = 0;
    if (isRunning) {
        clearInterval(intervalID);
        handleBeat(); 
        startClicking();
    }
});

accentToggle.addEventListener('change', function() {
    accentEnabled = accentToggle.checked;
    if (isRunning) {
        clearInterval(intervalID);
        beatCount = 0; 
        handleBeat();
        startClicking();
    }
});

soundSelector.addEventListener('change', function() {
    selectedSound = soundSelector.value;
    if (isRunning) {
        clearInterval(intervalID);
        beatCount = 0;
        handleBeat();
        startClicking();
    }
});
*/
// ====================================
// 1. ZÁKLADNÍ NASTAVENÍ A PROMĚNNÉ
// ====================================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// Reference na HTML prvky (podle tvých českých ID)
const posuvnikBpm = document.getElementById("posuvnik-bpm");
const zobrazeniBpm = document.getElementById("zobrazeni-bpm");
const tlacitkoStartStop = document.getElementById("tlacitko-start-stop");
const vyberPocetDob = document.getElementById("pocet-dob");
const zobrazeniAktualniDoby = document.getElementById("aktualni-doba");
const prepinacAkcentu = document.getElementById("prepinac-akcentu");
const vyberZvuku = document.getElementById("vyber-zvuku");

// Stavové proměnné
let jeZapnuto = false;
let casovacId = null;
let aktualniDoba = 0;      // Počítadlo (0, 1, 2, 3...)
let pristiCasUderu = 0.0;  // Kdy má zaznít další úder
const planovaciOkno = 0.1; // Jak dopředu plánujeme (s)
const predstih = 25;       // Jak často běží smyčka (ms)

// ====================================
// 2. POKROČILÁ VÝROBA ZVUKŮ (PŮVODNÍ KVALITA)
// ====================================

// Pomocná funkce: Vyrobí "šum" pro Hi-Hat (aby to znělo jako činel, ne jako pípání)
function vytvorSumovyBuffer() {
    const velikostBufferu = audioCtx.sampleRate * 2; // 2 sekundy šumu
    const buffer = audioCtx.createBuffer(1, velikostBufferu, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < velikostBufferu; i++) {
        // Generujeme náhodná čísla (bílý šum)
        data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}
const sumovyBuffer = vytvorSumovyBuffer(); // Uložíme si ho do paměti

// --- FUNKCE PRO JEDNOTLIVÉ NÁSTROJE ---

// 1. Standardní klik (TikTak) - Dřevěný zvuk
function hrajStandardniKlik(cas, jeAkcent) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    // Původní frekvence: 880Hz (akcent) / 440Hz (běžný)
    osc.frequency.value = jeAkcent ? 880 : 440; 
    osc.type = 'sine';

    // Krátká obálka (click)
    gain.gain.setValueAtTime(jeAkcent ? 1.0 : 0.6, cas);
    gain.gain.exponentialRampToValueAtTime(0.001, cas + 0.1);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(cas);
    osc.stop(cas + 0.1);
}

// 2. Buben (Kick) - Hluboký dunivý zvuk
function hrajBuben(cas) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    // Frekvenční skluz (z 150Hz rychle dolů na 0.01Hz) - to dělá to "duc"
    osc.frequency.setValueAtTime(150, cas);
    osc.frequency.exponentialRampToValueAtTime(0.01, cas + 0.5);
    osc.type = 'sine';

    // Hlasitostní obálka
    gain.gain.setValueAtTime(1, cas);
    gain.gain.exponentialRampToValueAtTime(0.001, cas + 0.5);

    osc.start(cas);
    osc.stop(cas + 0.5);
}

// 3. Činel (Hi-Hat) - Syčivý zvuk
function hrajCinel(cas) {
    const zdrojSumu = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    const filtr = audioCtx.createBiquadFilter();

    // Použijeme ten šum, co jsme vyrobili nahoře
    zdrojSumu.buffer = sumovyBuffer;
    
    // Highpass filtr (ořízne basy, nechá jen výšky)
    filtr.type = 'highpass';
    filtr.frequency.value = 5000;

    // Propojení: Šum -> Filtr -> Hlasitost -> Repráky
    zdrojSumu.connect(filtr);
    filtr.connect(gain);
    gain.connect(audioCtx.destination);

    // Velmi krátký a ostrý zvuk
    gain.gain.setValueAtTime(0.6, cas);
    gain.gain.exponentialRampToValueAtTime(0.001, cas + 0.1);

    zdrojSumu.start(cas);
    zdrojSumu.stop(cas + 0.1);
}

// 4. Triangl - Cinkavý kovový zvuk
function hrajTriangl(cas) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle'; // Trojúhelníková vlna zní kovově
    osc.frequency.setValueAtTime(3000, cas); // Vysoká frekvence

    // Dlouhý dozvuk (release)
    gain.gain.setValueAtTime(0.4, cas);
    gain.gain.exponentialRampToValueAtTime(0.001, cas + 0.8);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(cas);
    osc.stop(cas + 0.8);
}

// ====================================
// 3. LOGIKA VÝBĚRU A PLÁNOVÁNÍ
// ====================================

function planovac() {
    while (pristiCasUderu < audioCtx.currentTime + planovaciOkno) {
        naplanujUder(pristiCasUderu);
        posunCas();
    }
}

function naplanujUder(cas) {
    const pocetDob = parseInt(vyberPocetDob.value);
    
    // Zjistíme, kolikátá je to doba (0 = první doba, 1 = druhá...)
    const cisloDoby = aktualniDoba % pocetDob; 
    const jePrvniDoba = (cisloDoby === 0);
    const zobrazeneCislo = cisloDoby + 1; // Pro lidi ukazujeme 1, 2, 3 (ne 0, 1, 2)

    // 1. Přehrání zvuku
    const vybranyZvuk = vyberZvuku.value;

    if (jePrvniDoba && prepinacAkcentu.checked) {
        // Akcent hraje vždy vybraný nástroj
        if (vybranyZvuk === 'buben') hrajBuben(cas);
        else if (vybranyZvuk === 'cinel') hrajCinel(cas);
        else if (vybranyZvuk === 'triangl') hrajTriangl(cas);
        else hrajStandardniKlik(cas, true); // TikTak Akcent
    } else {
        // Ostatní doby hrají vždy "jemné tiknutí", aby vynikl akcent
        // (Pokud chceš, aby i buben hrál na každou dobu buben, odkomentuj logiku níže)
        hrajStandardniKlik(cas, false); 
    }

    // 2. Vizuální aktualizace (Synchronizovaná)
    // Protože zvuk plánujeme dopředu, musíme i změnu čísla zpozdit, aby bliklo přesně se zvukem
    const zpozdeni = Math.max(0, (cas - audioCtx.currentTime) * 1000);
    
    setTimeout(() => {
        // Pouze pokud metronom stále běží, aktualizujeme číslo
        if (jeZapnuto) {
            zobrazeniAktualniDoby.innerText = zobrazeneCislo;
        }
    }, zpozdeni);
}

function posunCas() {
    const bpm = parseInt(posuvnikBpm.value);
    const sekundyNaUder = 60.0 / bpm;
    pristiCasUderu += sekundyNaUder;
    aktualniDoba++;
}

// ====================================
// 4. OVLÁDÁNÍ (START / STOP / RESET)
// ====================================

tlacitkoStartStop.addEventListener('click', function() {
    if (!audioCtx) {
        // Inicializace audia při prvním kliknutí (nutné pro prohlížeče)
        audioCtx.resume();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    if (jeZapnuto) {
        // --- ZASTAVENÍ ---
        jeZapnuto = false;
        clearInterval(casovacId);
        
        // Změna tlačítka
        this.textContent = "Spustit";
        this.classList.remove('hraje'); // Změna barvy na zelenou
        
        // RESETOVÁNÍ POČÍTADLA
        aktualniDoba = 0;
        zobrazeniAktualniDoby.innerText = "1"; // Okamžitý reset čísla na 1
        
    } else {
        // --- SPUŠTĚNÍ ---
        jeZapnuto = true;
        
        // Restart hodnot
        aktualniDoba = 0;
        pristiCasUderu = audioCtx.currentTime + 0.05; // Malinká prodleva na start
        
        // Spuštění smyčky
        casovacId = setInterval(planovac, predstih);
        
        // Změna tlačítka
        this.textContent = "Zastavit";
        this.classList.add('hraje'); // Změna barvy na červenou
    }
});

// Aktualizace BPM při posunu
posuvnikBpm.addEventListener('input', function() {
    zobrazeniBpm.textContent = this.value;
});

