// Game State
const state = {
  currentTab: 'case-files',
  currentMiniTab: 'suspects',
  selectedSuspectId: null,
  selectedBoardNodeId: null,
  // Game progression flags
  unlockedClues: {
    digitalis_vial: true,       // Available at start
    whiskey_decanter: true,     // Available at start
    security_log: false,        // Needs decryption
    sister_painting: false,     // Unlocked after questioning Evelyn
    charred_scrap: false        // Unlocked after confronting Alistair
  },
  decryptedLog: false,          // Access logs decrypter state
  evelynStudioAsked: false,     // Unlocks painting search
  alistairAlibiContradicted: false, // Unlocks charred scrap search
  askedQuestions: new Set(),    // Track what questions were asked
  boardConnections: [],         // Array of [node1, node2]
  isTyping: false,              // Typewriter printing check
  audioEnabled: false
};

// Web Audio API Synth Settings
let audioCtx = null;
let droneOsc1 = null;
let droneOsc2 = null;
let filterNode = null;
let masterGain = null;

// Initialize particles and event listeners
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initGameUI();
  setupCanvasResize();
  animateCanvas();
});

// Particle System
function initParticles() {
  const container = document.getElementById('particles-container');
  if (!container) return;
  
  const particleCount = 40;
  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.className = 'ambient-light';
    
    // Random sizes, positions, opacities
    const size = Math.random() * 6 + 2;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${Math.random() * 100}vw`;
    particle.style.top = `${Math.random() * 100}vh`;
    particle.style.background = Math.random() > 0.5 ? '#d4af37' : '#e63946';
    particle.style.opacity = Math.random() * 0.15 + 0.05;
    particle.style.filter = `blur(${Math.random() * 3 + 1}px)`;
    
    container.appendChild(particle);
    
    // Animate individually
    animateParticle(particle);
  }
}

function animateParticle(el) {
  const speedX = (Math.random() - 0.5) * 0.4;
  const speedY = -Math.random() * 0.3 - 0.1;
  let posX = parseFloat(el.style.left);
  let posY = parseFloat(el.style.top);
  
  function step() {
    posX += speedX;
    posY += speedY;
    
    if (posY < -5) {
      posY = 105;
      posX = Math.random() * 100;
    }
    if (posX < -5 || posX > 105) {
      posX = Math.random() * 100;
    }
    
    el.style.left = `${posX}vw`;
    el.style.top = `${posY}vh`;
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// Sound Effects Synthesizer
function initAudio() {
  if (audioCtx) return;
  
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
    
    // Create Low Ambient Drone
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0, audioCtx.currentTime);
    
    filterNode = audioCtx.createBiquadFilter();
    filterNode.type = 'lowpass';
    filterNode.frequency.setValueAtTime(150, audioCtx.currentTime);
    filterNode.Q.setValueAtTime(1, audioCtx.currentTime);
    
    droneOsc1 = audioCtx.createOscillator();
    droneOsc1.type = 'sawtooth';
    droneOsc1.frequency.setValueAtTime(55, audioCtx.currentTime); // A1
    
    droneOsc2 = audioCtx.createOscillator();
    droneOsc2.type = 'triangle';
    droneOsc2.frequency.setValueAtTime(55.5, audioCtx.currentTime); // detuned
    
    droneOsc1.connect(filterNode);
    droneOsc2.connect(filterNode);
    filterNode.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    
    droneOsc1.start();
    droneOsc2.start();
  } catch (e) {
    console.error('Web Audio API not supported', e);
  }
}

function toggleMute() {
  const btnText = document.getElementById('audio-btn-text');
  
  if (!state.audioEnabled) {
    initAudio();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    masterGain.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 1.5);
    state.audioEnabled = true;
    btnText.textContent = "Audio On";
    playBeep(440, 0.05, 0.1);
  } else {
    if (masterGain) {
      masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.8);
    }
    state.audioEnabled = false;
    btnText.textContent = "Audio Off";
  }
}

function playBeep(freq = 600, duration = 0.03, volume = 0.05) {
  if (!state.audioEnabled || !audioCtx) return;
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

// Game Core UI Loader
function initGameUI() {
  // Populate Case Overview text
  document.getElementById('case-overview-text').textContent = storyData.caseOverview.summary;
  
  // Render subtabs
  renderDossierSuspects();
  renderCluesTab();
  renderInterrogationMenu();
  renderEvidenceBoard();
  populateAccuseSelects();
}

// Tab Switching System
function switchTab(tabId) {
  state.currentTab = tabId;
  
  // Update nav active classes
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
  });
  
  // Match links
  const targetBtnId = {
    'case-files': 'nav-btn-case',
    'interrogation': 'nav-btn-interrogate',
    'evidence-board': 'nav-btn-board',
    'accuse-killer': 'nav-btn-accuse'
  }[tabId];
  
  if (targetBtnId) {
    document.getElementById(targetBtnId).classList.add('active');
  }

  // Update Top Bar text
  document.getElementById('active-tab-title').textContent = tabId.replace('-', ' ').toUpperCase();
  
  // Hide all sections, show active
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.remove('active');
  });
  
  const activePane = document.getElementById(`pane-${tabId}`);
  if (activePane) {
    activePane.classList.add('active');
  }
  
  // Trigger board canvas redraw on switching to board tab
  if (tabId === 'evidence-board') {
    setTimeout(resizeCanvas, 50); // slight delay to ensure tab displays and widths calculate
  }
  
  // Play subtle UI click
  playBeep(330, 0.04, 0.05);
}

// Mini Tabs inside Case Files
function switchMiniTab(miniTabId) {
  state.currentMiniTab = miniTabId;
  
  document.querySelectorAll('.tab-btn-mini').forEach(btn => {
    btn.classList.remove('active');
  });
  document.getElementById(`mini-tab-btn-${miniTabId}`).classList.add('active');
  
  document.querySelectorAll('.dossier-tab-pane').forEach(pane => {
    pane.classList.remove('active');
  });
  document.getElementById(`mini-pane-${miniTabId}`).classList.add('active');
  
  playBeep(380, 0.03, 0.05);
}

// Render Dossier Suspect Cards
function renderDossierSuspects() {
  const container = document.getElementById('mini-pane-suspects');
  container.innerHTML = '';
  
  storyData.suspects.forEach(suspect => {
    const card = document.createElement('div');
    card.className = 'suspect-small-card';
    
    // Dynamic SVG icon base on role
    let silhouetteSVG = `<svg viewBox="0 0 24 24" style="width:30px;height:30px;fill:currentColor;"><path d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z"/></svg>`;
    
    card.innerHTML = `
      <div class="suspect-silhouette">
        ${silhouetteSVG}
      </div>
      <div class="suspect-details">
        <div class="suspect-name-row">
          <h3 class="suspect-name">${suspect.name}</h3>
          <span class="suspect-role-badge">${suspect.role}</span>
        </div>
        <p class="suspect-short-bio">${suspect.bio}</p>
        <div style="font-size:0.75rem;margin-top:8px;color:var(--accent-gold);">
          <strong>Alibi:</strong> ${suspect.initialAlibi}
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

// Render Clues inside Archive Tab
function renderCluesTab() {
  const container = document.getElementById('mini-pane-clues');
  container.innerHTML = '';
  
  storyData.clues.forEach(clue => {
    const clueCard = document.createElement('div');
    clueCard.className = 'suspect-small-card';
    clueCard.style.borderLeft = '3px solid var(--accent-crimson)';
    
    const isUnlocked = state.unlockedClues[clue.id];
    
    if (isUnlocked) {
      clueCard.innerHTML = `
        <div class="suspect-silhouette" style="color:var(--accent-crimson);">
          <svg viewBox="0 0 24 24" style="width:28px;height:28px;fill:currentColor;"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
        </div>
        <div class="suspect-details">
          <div class="suspect-name-row">
            <h3 class="suspect-name" style="color:var(--text-primary);">${clue.name}</h3>
            <span class="suspect-role-badge" style="background:rgba(230,57,70,0.1);color:var(--accent-crimson);">EVIDENCE ACCESSIBLE</span>
          </div>
          <p class="suspect-short-bio">${clue.description}</p>
          <div style="font-size:0.7rem;color:var(--text-secondary);margin-top:6px;font-style:italic;">
            Source: ${clue.source}
          </div>
        </div>
      `;
    } else {
      // Locked states with action triggers
      let buttonHTML = '';
      let titleText = 'Unknown Clue File';
      let descriptionText = 'This evidence file is currently locked or hidden. Uncover leads through interrogation.';
      
      if (clue.id === 'security_log') {
        titleText = 'Encrypted Mansion Security Log';
        descriptionText = 'A security terminal log capturing hallway entry codes. Encryption active.';
        buttonHTML = `<button class="footer-btn" style="margin-top:10px;font-size:0.7rem;border-color:var(--accent-gold);color:var(--accent-gold);" onclick="triggerDecryption()">Decrypt Security Code</button>`;
      } else if (clue.id === 'sister_painting') {
        titleText = 'Locked Artist Studio Archive';
        descriptionText = 'Evelyn\'s painting landscape is locked away in her garden cabin. You need a reason to inspect it.';
        if (state.evelynStudioAsked) {
          buttonHTML = `<button class="footer-btn" style="margin-top:10px;font-size:0.7rem;border-color:var(--accent-gold);color:var(--accent-gold);" onclick="unlockClueFile('sister_painting')">Examine Evelyn's Studio Painting</button>`;
        }
      } else if (clue.id === 'charred_scrap') {
        titleText = 'Drawing Room Fireplace Hearth';
        descriptionText = 'The ashes contain burned debris. You have no reason to search here yet.';
        if (state.alistairAlibiContradicted) {
          buttonHTML = `<button class="footer-btn" style="margin-top:10px;font-size:0.7rem;border-color:var(--accent-gold);color:var(--accent-gold);" onclick="unlockClueFile('charred_scrap')">Sift drawing room ashes</button>`;
        }
      }
      
      clueCard.innerHTML = `
        <div class="suspect-silhouette" style="color:var(--text-secondary);opacity:0.5;">
          <svg viewBox="0 0 24 24" style="width:28px;height:28px;fill:currentColor;"><path d="M18,8H17V6A5,5 0 0,0 12,1A5,5 0 0,0 7,6V8H6A2,2 0 0,0 4,10V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V10A2,2 0 0,0 18,8M8.9,6C8.9,4.29 10.29,2.9 12,2.9C13.71,2.9 15.1,4.29 15.1,6V8H8.9V6M18,20H6V10H18V20M12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17A2,2 0 0,0 14,15A2,2 0 0,0 12,13Z"/></svg>
        </div>
        <div class="suspect-details">
          <h3 class="suspect-name" style="color:var(--text-secondary);">${titleText}</h3>
          <p class="suspect-short-bio" style="margin-top:5px;font-style:italic;">${descriptionText}</p>
          ${buttonHTML}
        </div>
      `;
    }
    
    container.appendChild(clueCard);
  });
}

// Unlock clue utility
function unlockClueFile(clueId) {
  state.unlockedClues[clueId] = true;
  playBeep(700, 0.15, 0.08);
  renderCluesTab();
  renderEvidenceBoard(); // redraw board nodes
  populateAccuseSelects(); // update accusation inputs
  
  // Refresh interrogation lists since new clues could unlock confrontations
  renderQuestions();
}

// Mini Decryption game
function triggerDecryption() {
  const container = document.getElementById('mini-pane-clues');
  // Find security log index card and replace button with a visual hacking progress bar
  const logCard = container.children[1]; // security_log is index 1
  if (!logCard) return;
  
  logCard.innerHTML = `
    <div class="suspect-silhouette" style="color:var(--accent-gold);">
      <svg viewBox="0 0 24 24" style="width:28px;height:28px;fill:currentColor;"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2zm0-4H7V7h10v2zm0 8H7v-2h10v2z"/></svg>
    </div>
    <div class="suspect-details" style="display:flex;flex-direction:column;gap:5px;">
      <h3 class="suspect-name" style="color:var(--accent-gold);">Decrypting Security logs...</h3>
      <div style="background:rgba(255,255,255,0.05);height:6px;border-radius:3px;overflow:hidden;margin-top:5px;width:100%;">
        <div id="decryption-progress" style="background:var(--accent-gold);height:100%;width:0%;transition:width 0.1s linear;"></div>
      </div>
      <div style="font-size:0.65rem;color:var(--text-secondary);margin-top:2px;">Bypassing firewall...</div>
    </div>
  `;
  
  let progress = 0;
  const interval = setInterval(() => {
    progress += 4;
    const bar = document.getElementById('decryption-progress');
    if (bar) bar.style.width = `${progress}%`;
    
    // Play clicking noise
    playBeep(800 + Math.random() * 200, 0.01, 0.02);
    
    if (progress >= 100) {
      clearInterval(interval);
      unlockClueFile('security_log');
    }
  }, 100);
}

// ==========================================================================
// INTERROGATION MODULE
// ==========================================================================
function renderInterrogationMenu() {
  const container = document.getElementById('interrogate-menu');
  container.innerHTML = '';
  
  storyData.suspects.forEach(suspect => {
    const item = document.createElement('div');
    item.className = 'suspect-menu-item';
    if (state.selectedSuspectId === suspect.id) {
      item.classList.add('active');
    }
    
    item.onclick = () => selectSuspectForInterrogation(suspect.id);
    
    item.innerHTML = `
      <div class="suspect-silhouette" style="width:36px;height:36px;">
        <svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:currentColor;"><path d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z"/></svg>
      </div>
      <div class="menu-item-info">
        <div class="menu-item-name">${suspect.name}</div>
        <div class="menu-item-role">${suspect.role}</div>
      </div>
    `;
    
    container.appendChild(item);
  });
}

function selectSuspectForInterrogation(suspectId) {
  if (state.isTyping) return; // wait for typing to finish
  state.selectedSuspectId = suspectId;
  
  // Highlight active
  renderInterrogationMenu();
  
  const suspect = storyData.suspects.find(s => s.id === suspectId);
  document.getElementById('interrogate-name').textContent = suspect.name;
  document.getElementById('interrogate-role').textContent = suspect.role;
  
  // Clear chat, inject intro
  const chatBox = document.getElementById('interrogate-chat-box');
  chatBox.innerHTML = '';
  
  appendChatBubble('suspect', suspect.name, storyData.interrogations[suspectId].introduction);
  
  // Show questions pane
  document.getElementById('interrogate-options-box').style.display = 'block';
  renderQuestions();
  
  playBeep(450, 0.05, 0.05);
}

function renderQuestions() {
  if (!state.selectedSuspectId) return;
  
  const container = document.getElementById('interrogate-questions-container');
  container.innerHTML = '';
  
  const config = storyData.interrogations[state.selectedSuspectId];
  
  config.questions.forEach(q => {
    // Check lock conditions
    let isLocked = false;
    let lockMessage = "";
    
    if (q.requiresClue && !state.unlockedClues[q.requiresClue]) {
      isLocked = true;
      const clueConfig = storyData.clues.find(c => c.id === q.requiresClue);
      lockMessage = `Requires Clue: ${clueConfig ? clueConfig.name : 'Unknown Evidence'}`;
    }
    
    // Alistair confrontation requires checking Evelyn studio alibi first
    if (q.id === 'alistair_confront_evelyn' && !state.evelynStudioAsked) {
      isLocked = true;
      lockMessage = "Confrontation Locked: Ask Evelyn about her studio first";
    }
    
    const btn = document.createElement('button');
    btn.className = `question-btn ${q.requiresConfrontation ? 'confront' : ''}`;
    
    if (isLocked) {
      btn.style.opacity = '0.5';
      btn.style.cursor = 'not-allowed';
      btn.innerHTML = `
        <span>${q.text}</span>
        <span class="question-lock-msg">
          <svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:currentColor;"><path d="M12,17A2,2 0 0,0 14,15A2,2 0 0,0 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10A2,2 0 0,1 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z"/></svg>
          ${lockMessage}
        </span>
      `;
      btn.onclick = (e) => {
        e.preventDefault();
        playBeep(200, 0.1, 0.05); // Error buzz
      };
    } else {
      btn.innerHTML = `
        <span>${q.text}</span>
        <svg viewBox="0 0 24 24" style="width:16px;height:16px;fill:currentColor;"><path d="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z"/></svg>
      `;
      btn.onclick = () => askQuestion(q);
    }
    
    container.appendChild(btn);
  });
}

function askQuestion(q) {
  if (state.isTyping) return;
  
  const chatBox = document.getElementById('interrogate-chat-box');
  const suspect = storyData.suspects.find(s => s.id === state.selectedSuspectId);
  
  // 1. Add detective bubble
  appendChatBubble('detective', 'Detective', q.text);
  
  // Scroll to bottom
  chatBox.scrollTop = chatBox.scrollHeight;
  
  // Disable actions temporarily
  state.isTyping = true;
  document.querySelectorAll('.question-btn').forEach(btn => btn.style.pointerEvents = 'none');
  
  // Trigger game progression state based on question asked
  if (q.id === 'evelyn_studio') {
    state.evelynStudioAsked = true;
  }
  if (q.id === 'alistair_confront_evelyn') {
    state.alistairAlibiContradicted = true;
  }
  
  // 2. Typewriter response after short delay
  setTimeout(() => {
    // Generate typing sound
    let charIndex = 0;
    const responseText = q.response;
    
    // Insert response bubble container
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble suspect';
    bubble.innerHTML = `<div class="chat-name">${suspect.name}</div><span class="type-container"></span>`;
    chatBox.appendChild(bubble);
    
    const textSpan = bubble.querySelector('.type-container');
    
    function typeChar() {
      if (charIndex < responseText.length) {
        textSpan.textContent += responseText.charAt(charIndex);
        charIndex++;
        
        // Random clicks for letters
        if (Math.random() > 0.4) {
          playBeep(600 + Math.random() * 200, 0.005, 0.015);
        }
        
        chatBox.scrollTop = chatBox.scrollHeight;
        setTimeout(typeChar, 15 + Math.random() * 15);
      } else {
        // Typing finished
        state.isTyping = false;
        document.querySelectorAll('.question-btn').forEach(btn => btn.style.pointerEvents = 'auto');
        state.askedQuestions.add(q.id);
        
        // Check triggers for unlocking clues
        checkProgressTriggers();
      }
    }
    typeChar();
    
  }, 600);
}

function appendChatBubble(sender, name, text) {
  const chatBox = document.getElementById('interrogate-chat-box');
  const bubble = document.createElement('div');
  bubble.className = `chat-bubble ${sender}`;
  bubble.innerHTML = `
    <div class="chat-name">${name}</div>
    <div>${text}</div>
  `;
  chatBox.appendChild(bubble);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function checkProgressTriggers() {
  // If Evelyn asked about studio, update Clues display to show button
  if (state.evelynStudioAsked && !state.unlockedClues.sister_painting) {
    renderCluesTab();
  }
  // If Alistair confronted, update Clues display to reveal fireplace scrap search
  if (state.alistairAlibiContradicted && !state.unlockedClues.charred_scrap) {
    renderCluesTab();
  }
  renderQuestions();
}

// ==========================================================================
// EVIDENCE BOARD MODULE (CANVAS RED STRINGS)
// ==========================================================================
function renderEvidenceBoard() {
  const grid = document.getElementById('board-grid-nodes');
  grid.innerHTML = '';
  
  // Render Suspect Nodes
  storyData.suspects.forEach((suspect, idx) => {
    const node = document.createElement('div');
    node.className = 'board-node suspect';
    node.id = `node-${suspect.id}`;
    node.dataset.nodeId = suspect.id;
    node.style.gridColumn = `${idx + 1}`;
    node.style.gridRow = '1';
    
    if (state.selectedBoardNodeId === suspect.id) {
      node.classList.add('selected');
    }
    
    node.onclick = () => selectBoardNode(suspect.id);
    
    node.innerHTML = `
      <div class="node-header">
        <span class="node-type">Suspect</span>
        <svg viewBox="0 0 24 24" style="width:14px;height:14px;fill:currentColor;"><path d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z"/></svg>
      </div>
      <h4 class="node-title">${suspect.name}</h4>
      <p class="node-desc">${suspect.role}</p>
    `;
    
    grid.appendChild(node);
  });
  
  // Render Clue Nodes (only unlocked ones)
  let colIdx = 1;
  let rowIdx = 2;
  storyData.clues.forEach((clue) => {
    if (!state.unlockedClues[clue.id]) return;
    
    const node = document.createElement('div');
    node.className = 'board-node clue';
    node.id = `node-${clue.id}`;
    node.dataset.nodeId = clue.id;
    node.style.gridColumn = `${colIdx}`;
    node.style.gridRow = `${rowIdx}`;
    
    if (state.selectedBoardNodeId === clue.id) {
      node.classList.add('selected');
    }
    
    node.onclick = () => selectBoardNode(clue.id);
    
    node.innerHTML = `
      <div class="node-header">
        <span class="node-type">Evidence</span>
        <svg viewBox="0 0 24 24" style="width:14px;height:14px;fill:currentColor;"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
      </div>
      <h4 class="node-title">${clue.name}</h4>
      <p class="node-desc" style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${clue.description}</p>
    `;
    
    grid.appendChild(node);
    
    colIdx++;
    if (colIdx > 4) {
      colIdx = 1;
      rowIdx++;
    }
  });
  
  // Recalculate connections list sidebar
  renderActiveConnectionsList();
}

function selectBoardNode(nodeId) {
  if (!state.selectedBoardNodeId) {
    // Select first node
    state.selectedBoardNodeId = nodeId;
    playBeep(450, 0.05, 0.05);
  } else {
    // If same node clicked again, deselect
    if (state.selectedBoardNodeId === nodeId) {
      state.selectedBoardNodeId = null;
      playBeep(350, 0.04, 0.05);
    } else {
      // Connect first node to second node
      toggleConnection(state.selectedBoardNodeId, nodeId);
      state.selectedBoardNodeId = null;
    }
  }
  
  renderEvidenceBoard();
}

function toggleConnection(node1, node2) {
  // Sort IDs so comparison is order-independent
  const sorted = [node1, node2].sort();
  const existingIndex = state.boardConnections.findIndex(c => c[0] === sorted[0] && c[1] === sorted[1]);
  
  if (existingIndex > -1) {
    // Remove
    state.boardConnections.splice(existingIndex, 1);
    playBeep(300, 0.06, 0.05);
  } else {
    // Add
    state.boardConnections.push(sorted);
    playBeep(650, 0.1, 0.06);
  }
  
  renderActiveConnectionsList();
}

function clearAllConnections() {
  state.boardConnections = [];
  state.selectedBoardNodeId = null;
  playBeep(200, 0.2, 0.08);
  renderEvidenceBoard();
}

function deleteConnection(n1, n2) {
  toggleConnection(n1, n2);
  renderEvidenceBoard();
}

function renderActiveConnectionsList() {
  const container = document.getElementById('active-connections-list');
  container.innerHTML = '';
  
  if (state.boardConnections.length === 0) {
    container.innerHTML = `<div style="font-size:0.75rem;color:var(--text-secondary);font-style:italic;">No active links. Click a suspect card, then click an evidence card to draw a thread.</div>`;
    return;
  }
  
  state.boardConnections.forEach(conn => {
    // Get legible names
    const getLegibleName = (id) => {
      const suspect = storyData.suspects.find(s => s.id === id);
      if (suspect) return suspect.name;
      const clue = storyData.clues.find(c => c.id === id);
      if (clue) return clue.name;
      return id;
    };
    
    const name1 = getLegibleName(conn[0]);
    const name2 = getLegibleName(conn[1]);
    
    const item = document.createElement('div');
    item.className = 'connection-item';
    item.innerHTML = `
      <span class="connection-text">${name1} <span class="connection-arrow">&bull;</span> ${name2}</span>
      <button class="connection-delete" onclick="deleteConnection('${conn[0]}', '${conn[1]}')">&times;</button>
    `;
    container.appendChild(item);
  });
}

// Canvas Line Renderer
function setupCanvasResize() {
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  const canvas = document.getElementById('string-canvas');
  const workspace = document.getElementById('board-workspace-area');
  if (!canvas || !workspace) return;
  
  canvas.width = workspace.scrollWidth;
  canvas.height = workspace.scrollHeight;
  canvas.style.width = workspace.scrollWidth + 'px';
  canvas.style.height = workspace.scrollHeight + 'px';
}

function animateCanvas() {
  drawCanvasLines();
  requestAnimationFrame(animateCanvas);
}

function drawCanvasLines() {
  const canvas = document.getElementById('string-canvas');
  if (!canvas || state.currentTab !== 'evidence-board') return;
  
  const workspace = document.getElementById('board-workspace-area');
  if (!workspace) return;
  
  // Auto-resize canvas backing pixels and style dimensions to prevent coordinate scaling bugs
  if (canvas.width !== workspace.scrollWidth || canvas.height !== workspace.scrollHeight) {
    canvas.width = workspace.scrollWidth;
    canvas.height = workspace.scrollHeight;
    canvas.style.width = workspace.scrollWidth + 'px';
    canvas.style.height = workspace.scrollHeight + 'px';
  }
  
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const workspaceRect = workspace.getBoundingClientRect();
  
  const time = Date.now() * 0.003; // pulsing time variable
  
  state.boardConnections.forEach(conn => {
    const el1 = document.getElementById(`node-${conn[0]}`);
    const el2 = document.getElementById(`node-${conn[1]}`);
    
    if (!el1 || !el2) return;
    
    const rect1 = el1.getBoundingClientRect();
    const rect2 = el2.getBoundingClientRect();
    
    // Middle point coordinates relative to canvas (taking scroll position into account)
    const x1 = (rect1.left + rect1.width / 2) - workspaceRect.left + workspace.scrollLeft;
    const y1 = (rect1.top + rect1.height / 2) - workspaceRect.top + workspace.scrollTop;
    
    const x2 = (rect2.left + rect2.width / 2) - workspaceRect.left + workspace.scrollLeft;
    const y2 = (rect2.top + rect2.height / 2) - workspaceRect.top + workspace.scrollTop;
    
    // Draw string shadow
    ctx.shadowColor = '#e63946';
    ctx.shadowBlur = 8 + Math.sin(time) * 4; // pulsing drop-shadow
    
    // Crimson string lines
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    
    // Add a slight curve to resemble string tension
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2 + 15; // dip in the middle
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 2.5 + Math.sin(time) * 0.5; // pulsing line width
    ctx.stroke();
    
    // Pin tags at end points
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.arc(x1, y1, 3, 0, Math.PI * 2);
    ctx.arc(x2, y2, 3, 0, Math.PI * 2);
    ctx.fill();
  });
}

// ==========================================================================
// ACCUSATION & FINAL VERDICT
// ==========================================================================
function populateAccuseSelects() {
  const killerSelect = document.getElementById('select-killer');
  // Preserve default option
  killerSelect.innerHTML = '<option value="" disabled selected>Select the Killer...</option>';
  
  storyData.suspects.forEach(suspect => {
    const opt = document.createElement('option');
    opt.value = suspect.id;
    opt.textContent = `${suspect.name} (${suspect.role})`;
    killerSelect.appendChild(opt);
  });
  
  const checkboxContainer = document.getElementById('evidence-checkboxes-container');
  checkboxContainer.innerHTML = '';
  
  storyData.clues.forEach(clue => {
    const isUnlocked = state.unlockedClues[clue.id];
    
    const label = document.createElement('label');
    label.className = 'evidence-checkbox-label';
    
    if (isUnlocked) {
      label.innerHTML = `
        <input type="checkbox" name="accuse-evidence" value="${clue.id}">
        <span><strong>${clue.name}</strong> - ${clue.description.substring(0, 75)}...</span>
      `;
    } else {
      label.style.opacity = '0.4';
      label.style.cursor = 'not-allowed';
      label.innerHTML = `
        <input type="checkbox" disabled>
        <span style="font-style:italic;">[Evidence File Locked] Uncover more details in the case.</span>
      `;
    }
    checkboxContainer.appendChild(label);
  });
}

function submitAccusation() {
  const killerSelect = document.getElementById('select-killer');
  const killerId = killerSelect.value;
  
  const checkedBoxes = document.querySelectorAll('input[name="accuse-evidence"]:checked');
  const selectedEvidenceIds = Array.from(checkedBoxes).map(box => box.value);
  
  const feedbackMsg = document.getElementById('indictment-feedback');
  feedbackMsg.className = 'feedback-msg';
  feedbackMsg.style.display = 'none';
  
  if (!killerId) {
    showFeedback('error', 'Select a primary suspect to indict.');
    return;
  }
  
  if (selectedEvidenceIds.length !== 3) {
    showFeedback('error', `Select exactly 3 pieces of supporting evidence to prosecute (You selected ${selectedEvidenceIds.length}).`);
    return;
  }
  
  // Verify solution
  const isCorrectKiller = (killerId === storyData.solution.killerId);
  
  // Check if the three selected evidence IDs match the required ones exactly (order independent)
  const requiredEvidence = storyData.solution.requiredEvidenceIds;
  const isCorrectEvidence = requiredEvidence.every(id => selectedEvidenceIds.includes(id)) && selectedEvidenceIds.every(id => requiredEvidence.includes(id));
  
  if (isCorrectKiller && isCorrectEvidence) {
    // Show victory screen!
    triggerVictory();
  } else {
    // Wrong accusation
    showFeedback('error', 'Indictment Rejected: The evidence files or the accused suspect do not form a airtight case. The suspects deny the claims and their alibis hold. Review the interrogation sheets and connect the files on the Evidence Board.');
    playBeep(180, 0.35, 0.15); // error buzzer sound
  }
}

function showFeedback(type, text) {
  const box = document.getElementById('indictment-feedback');
  box.textContent = text;
  box.className = `feedback-msg ${type}`;
  box.style.display = 'block';
}

function triggerVictory() {
  // Reveal modal overlay
  const modal = document.getElementById('victory-modal');
  modal.classList.add('active');
  
  // Set details
  document.getElementById('victory-explanation-box').innerHTML = `
    <h3 style="font-family:var(--font-heading);color:var(--accent-gold);margin-bottom:8px;">Verdict Accomplished</h3>
    <p style="font-size:0.85rem;line-height:1.5;color:var(--text-primary);">${storyData.solution.explanation}</p>
  `;
  
  // Set secret message
  document.getElementById('secret-msg-header').textContent = storyData.solution.secretMessage.header;
  document.getElementById('secret-msg-body').textContent = storyData.solution.secretMessage.body;
  
  playVictoryMelody();
}

function closeVictoryModal() {
  const modal = document.getElementById('victory-modal');
  modal.classList.remove('active');
}

function playVictoryMelody() {
  if (!state.audioEnabled || !audioCtx) return;
  
  // Play a beautiful synthetic love theme tone sequence!
  const notes = [
    { freq: 523.25, time: 0.1, dur: 0.25 }, // C5
    { freq: 587.33, time: 0.35, dur: 0.25 }, // D5
    { freq: 659.25, time: 0.6, dur: 0.5 },  // E5
    { freq: 783.99, time: 1.1, dur: 0.4 },  // G5
    { freq: 880.00, time: 1.5, dur: 0.8 }   // A5 (harmonious resolving sound)
  ];
  
  notes.forEach(note => {
    setTimeout(() => {
      playBeep(note.freq, note.dur, 0.08);
    }, note.time * 1000);
  });
}
