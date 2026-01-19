document.addEventListener('DOMContentLoaded', function() {
    // Data antrian
    let queueData = {
        prefix: 'A',
        nextNumber: 1,
        currentCall: null,
        selectedOperator: null,
        queueList: [],
        calledCount: 0,
        waitingCount: 0,
        skippedCount: 0,
        isCalling: false
    };
    
    // Data operator
    const operators = [
        { id: 1, name: 'Operator 1', location: 'Loket 1' },
        { id: 2, name: 'Operator 2', location: 'Loket 2' },
        { id: 3, name: 'Operator 3', location: 'Loket 3' },
        { id: 4, name: 'Operator 4', location: 'Loket 4' },
        { id: 5, name: 'Operator 5', location: 'Loket 5' },
        { id: 6, name: 'Operator 6', location: 'Loket 6' },
        { id: 7, name: 'Operator 7', location: 'Loket 7' },
        { id: 8, name: 'Operator 8', location: 'Loket 8' }
    ];
    
    // Elemen DOM
    const currentNumberElement = document.getElementById('current-number');
    const currentOperatorElement = document.getElementById('current-operator');
    const callStatusElement = document.getElementById('call-status');
    const queueListElement = document.getElementById('queue-list');
    const queueTotalElement = document.getElementById('queue-total');
    const calledCountElement = document.getElementById('called-count');
    const waitingCountElement = document.getElementById('waiting-count');
    const skippedCountElement = document.getElementById('skipped-count');
    const operatorListElement = document.getElementById('operator-list');
    const selectedOperatorNameElement = document.getElementById('selected-operator-name');
    const queuePrefixElement = document.getElementById('queue-prefix');
    const queueStartElement = document.getElementById('queue-start');
    const callBtn = document.getElementById('call-btn');
    const repeatBtn = document.getElementById('repeat-btn');
    const nextBtn = document.getElementById('next-btn');
    const resetQueueBtn = document.getElementById('reset-queue');
    const addQueueBtn = document.getElementById('add-queue');
    const volumeSlider = document.getElementById('volume');
    const volumeValueElement = document.getElementById('volume-value');
    const testVoiceBtn = document.getElementById('test-voice-btn');
    const callModal = document.getElementById('call-modal');
    const modalCallNumber = document.getElementById('modal-call-number');
    const modalCallOperator = document.getElementById('modal-call-operator');
    const closeCallBtn = document.getElementById('close-call-btn');
    const modalCloseBtn = document.querySelector('.modal-close');
    const callTimerElement = document.getElementById('call-timer');
    
    // Audio elements
    const callSound = document.getElementById('call-sound');
    const beepSound = document.getElementById('beep-sound');
    
    // Speech Synthesis
    const speech = window.speechSynthesis;
    let voices = [];
    let selectedVoice = null;
    let callTimer = null;
    let timerSeconds = 0;
    
    // Inisialisasi
    function init() {
        updateDateTime();
        setInterval(updateDateTime, 1000);
        
        loadQueueData();
        renderOperatorList();
        renderQueueList();
        updateStats();
        
        // Set default operator
        if (operators.length > 0) {
            selectOperator(operators[0]);
        }
        
        // Load voices for speech synthesis
        loadVoices();
        
        // Event listeners
        setupEventListeners();
        
        // Test audio
        beepSound.volume = volumeSlider.value / 100;
        callSound.volume = volumeSlider.value / 100;
    }
    
    // Update waktu dan tanggal
    function updateDateTime() {
        const now = new Date();
        const optionsDate = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const optionsTime = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
        
        document.getElementById('current-date').textContent = now.toLocaleDateString('id-ID', optionsDate);
        document.getElementById('current-time').textContent = now.toLocaleTimeString('id-ID', optionsTime);
    }
    
    // Load data antrian dari localStorage
    function loadQueueData() {
        const savedData = localStorage.getItem('queueData');
        if (savedData) {
            const parsedData = JSON.parse(savedData);
            Object.assign(queueData, parsedData);
            
            // Update UI dengan data yang disimpan
            queuePrefixElement.value = queueData.prefix;
            queueStartElement.value = queueData.nextNumber;
            
            // Jika ada panggilan aktif, reset status
            if (queueData.isCalling) {
                queueData.isCalling = false;
            }
        }
    }
    
    // Simpan data antrian ke localStorage
    function saveQueueData() {
        localStorage.setItem('queueData', JSON.stringify(queueData));
    }
    
    // Render daftar operator
    function renderOperatorList() {
        operatorListElement.innerHTML = '';
        
        operators.forEach(operator => {
            const operatorItem = document.createElement('div');
            operatorItem.className = 'operator-item';
            if (queueData.selectedOperator && queueData.selectedOperator.id === operator.id) {
                operatorItem.classList.add('active');
            }
            
            operatorItem.innerHTML = `
                <div class="operator-number">${operator.id}</div>
                <div class="operator-name">${operator.name}</div>
                <div class="operator-location">${operator.location}</div>
            `;
            
            operatorItem.addEventListener('click', () => {
                selectOperator(operator);
            });
            
            operatorListElement.appendChild(operatorItem);
        });
    }
    
    // Pilih operator
    function selectOperator(operator) {
        queueData.selectedOperator = operator;
        selectedOperatorNameElement.textContent = `${operator.name} (${operator.location})`;
        renderOperatorList();
        saveQueueData();
    }
    
    // Render daftar antrian
    function renderQueueList() {
        queueListElement.innerHTML = '';
        
        if (queueData.queueList.length === 0) {
            queueListElement.innerHTML = `
                <div class="empty-list">
                    <i class="fas fa-clipboard-list"></i>
                    <p>Belum ada antrian</p>
                </div>
            `;
        } else {
            // Tampilkan maksimal 10 antrian terbaru
            const recentQueue = [...queueData.queueList].reverse().slice(0, 10);
            
            recentQueue.forEach(item => {
                const queueItem = document.createElement('div');
                queueItem.className = 'queue-item';
                
                if (item.status === 'called') {
                    queueItem.classList.add('called');
                } else if (item.status === 'skipped') {
                    queueItem.classList.add('skipped');
                }
                
                const time = new Date(item.timestamp);
                const timeString = time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
                
                queueItem.innerHTML = `
                    <div class="item-number">${item.number}</div>
                    <div class="item-info">
                        <div class="item-operator">${item.operator.name}</div>
                        <div class="item-time">${timeString}</div>
                    </div>
                `;
                
                queueListElement.appendChild(queueItem);
            });
        }
        
        updateStats();
    }
    
    // Update statistik
    function updateStats() {
        queueTotalElement.textContent = queueData.queueList.length;
        
        const calledCount = queueData.queueList.filter(item => item.status === 'called').length;
        const waitingCount = queueData.queueList.filter(item => item.status === 'waiting').length;
        const skippedCount = queueData.queueList.filter(item => item.status === 'skipped').length;
        
        calledCountElement.textContent = calledCount;
        waitingCountElement.textContent = waitingCount;
        skippedCountElement.textContent = skippedCount;
        
        // Update queueData
        queueData.calledCount = calledCount;
        queueData.waitingCount = waitingCount;
        queueData.skippedCount = skippedCount;
    }
    
    // Tambah antrian baru
    function addQueue() {
        if (!queueData.selectedOperator) {
            alert('Pilih operator terlebih dahulu!');
            return;
        }
        
        const queueNumber = `${queueData.prefix}${queueData.nextNumber.toString().padStart(3, '0')}`;
        
        const newQueue = {
            id: Date.now(),
            number: queueNumber,
            operator: queueData.selectedOperator,
            timestamp: new Date().toISOString(),
            status: 'waiting'
        };
        
        queueData.queueList.push(newQueue);
        queueData.nextNumber++;
        
        // Update UI
        renderQueueList();
        saveQueueData();
        
        // Play sound
        beepSound.currentTime = 0;
        beepSound.play();
        
        // Update input start number
        queueStartElement.value = queueData.nextNumber;
    }
    
    // Panggil antrian berikutnya
    function callNextQueue() {
        if (queueData.isCalling) {
            alert('Sedang memanggil antrian, tunggu hingga selesai!');
            return;
        }
        
        // Cari antrian yang menunggu
        const waitingQueue = queueData.queueList.find(item => item.status === 'waiting');
        
        if (!waitingQueue) {
            alert('Tidak ada antrian yang menunggu!');
            return;
        }
        
        // Update status antrian
        waitingQueue.status = 'called';
        queueData.currentCall = waitingQueue;
        queueData.isCalling = true;
        
        // Update UI
        currentNumberElement.textContent = waitingQueue.number;
        currentOperatorElement.textContent = waitingQueue.operator.name;
        
        // Update status
        callStatusElement.innerHTML = '<i class="fas fa-volume-up"></i><span>SEDANG MEMANGGIL</span>';
        callStatusElement.style.color = '#e74c3c';
        
        // Tampilkan modal panggilan
        showCallModal(waitingQueue);
        
        // Play sound
        callSound.currentTime = 0;
        callSound.play();
        
        // Speak queue number
        speakQueue(waitingQueue);
        
        // Update UI
        renderQueueList();
        saveQueueData();
    }
    
    // Tampilkan modal panggilan
    function showCallModal(queue) {
        modalCallNumber.textContent = queue.number;
        modalCallOperator.textContent = queue.operator.name;
        callModal.style.display = 'flex';
        
        // Reset timer
        timerSeconds = 0;
        callTimerElement.textContent = timerSeconds;
        
        // Start timer
        if (callTimer) clearInterval(callTimer);
        callTimer = setInterval(() => {
            timerSeconds++;
            callTimerElement.textContent = timerSeconds;
        }, 1000);
    }
    
    // Tutup modal panggilan
    function closeCallModal() {
        callModal.style.display = 'none';
        queueData.isCalling = false;
        
        // Reset status
        callStatusElement.innerHTML = '<i class="fas fa-pause-circle"></i><span>SIAP MEMANGGIL</span>';
        callStatusElement.style.color = '';
        
        // Clear timer
        if (callTimer) {
            clearInterval(callTimer);
            callTimer = null;
        }
    }
    
    // Ulangi panggilan terakhir
    function repeatLastCall() {
        if (!queueData.currentCall) {
            alert('Belum ada antrian yang dipanggil!');
            return;
        }
        
        if (queueData.isCalling) {
            alert('Sedang memanggil antrian, tunggu hingga selesai!');
            return;
        }
        
        queueData.isCalling = true;
        
        // Update status
        callStatusElement.innerHTML = '<i class="fas fa-volume-up"></i><span>MENGULANGI PANGGILAN</span>';
        callStatusElement.style.color = '#e74c3c';
        
        // Tampilkan modal panggilan
        showCallModal(queueData.currentCall);
        
        // Play sound
        callSound.currentTime = 0;
        callSound.play();
        
        // Speak queue number
        speakQueue(queueData.currentCall);
    }
    
    // Lewati ke antrian berikutnya
    function skipToNext() {
        if (!queueData.currentCall) {
            alert('Belum ada antrian yang sedang dipanggil!');
            return;
        }
        
        // Tandai antrian saat ini sebagai terlewat
        const currentIndex = queueData.queueList.findIndex(item => item.id === queueData.currentCall.id);
        if (currentIndex !== -1) {
            queueData.queueList[currentIndex].status = 'skipped';
        }
        
        closeCallModal();
        callNextQueue();
    }
    
    // Reset antrian
    function resetQueue() {
        if (confirm('Apakah Anda yakin ingin mereset semua antrian? Data tidak dapat dikembalikan.')) {
            queueData.nextNumber = parseInt(queueStartElement.value) || 1;
            queueData.queueList = [];
            queueData.currentCall = null;
            queueData.isCalling = false;
            
            // Update UI
            currentNumberElement.textContent = '-';
            currentOperatorElement.textContent = 'Menunggu panggilan';
            callStatusElement.innerHTML = '<i class="fas fa-pause-circle"></i><span>SIAP MEMANGGIL</span>';
            callStatusElement.style.color = '';
            
            renderQueueList();
            saveQueueData();
        }
    }
    
    // Load voices untuk speech synthesis
    function loadVoices() {
        // Chrome membutuhkan event voiceschanged
        speech.onvoiceschanged = function() {
            voices = speech.getVoices();
            
            // Cari voice wanita berbahasa Indonesia
            selectedVoice = voices.find(voice => 
                voice.lang.includes('id') || 
                voice.name.toLowerCase().includes('female') ||
                voice.name.toLowerCase().includes('woman')
            );
            
            // Jika tidak ditemukan, gunakan voice default
            if (!selectedVoice && voices.length > 0) {
                selectedVoice = voices[0];
            }
        };
        
        // Coba load voices sekarang
        voices = speech.getVoices();
        if (voices.length > 0) {
            selectedVoice = voices.find(voice => 
                voice.lang.includes('id') || 
                voice.name.toLowerCase().includes('female') ||
                voice.name.toLowerCase().includes('woman')
            );
            
            if (!selectedVoice && voices.length > 0) {
                selectedVoice = voices[0];
            }
        }
    }
    
    // Fungsi untuk berbicara (text-to-speech)
    function speakQueue(queue) {
        if (!speech.speaking) {
            const text = `Nomor antrian ${queue.number.split('').join(' ')}, silakan menuju ke ${queue.operator.name}, ${queue.operator.location}`;
            
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.voice = selectedVoice;
            utterance.rate = 0.9; // Sedikit lebih lambat
            utterance.pitch = 1.2; // Sedikit lebih tinggi untuk suara wanita
            utterance.volume = volumeSlider.value / 100;
            
            utterance.onend = function() {
                // Setelah selesai berbicara, reset status setelah beberapa detik
                setTimeout(() => {
                    if (queueData.isCalling && queue.id === queueData.currentCall?.id) {
                        closeCallModal();
                    }
                }, 3000);
            };
            
            speech.speak(utterance);
        }
    }
    
    // Test suara
    function testVoice() {
        if (!speech.speaking) {
            const testText = "Ini adalah test suara sistem antrian S P M B SMA Negeri 1 Magetan.";
            
            const utterance = new SpeechSynthesisUtterance(testText);
            utterance.voice = selectedVoice;
            utterance.rate = 0.9;
            utterance.pitch = 1.2;
            utterance.volume = volumeSlider.value / 100;
            
            speech.speak(utterance);
            
            // Tampilkan notifikasi
            alert('Suara test sedang diputar. Periksa volume speaker Anda.');
        }
    }
    
    // Setup event listeners
    function setupEventListeners() {
        // Tombol panggil antrian
        callBtn.addEventListener('click', callNextQueue);
        
        // Tombol ulangi panggilan
        repeatBtn.addEventListener('click', repeatLastCall);
        
        // Tombol antrian berikutnya
        nextBtn.addEventListener('click', skipToNext);
        
        // Tombol reset antrian
        resetQueueBtn.addEventListener('click', resetQueue);
        
        // Tombol tambah antrian
        addQueueBtn.addEventListener('click', addQueue);
        
        // Pengaturan prefix
        queuePrefixElement.addEventListener('change', function() {
            queueData.prefix = this.value;
            saveQueueData();
        });
        
        // Pengaturan start number
        queueStartElement.addEventListener('change', function() {
            const newValue = parseInt(this.value);
            if (!isNaN(newValue) && newValue > 0) {
                queueData.nextNumber = newValue;
                saveQueueData();
            }
        });
        
        // Volume control
        volumeSlider.addEventListener('input', function() {
            const volume = this.value / 100;
            volumeValueElement.textContent = `${this.value}%`;
            
            // Update volume audio
            callSound.volume = volume;
            beepSound.volume = volume;
        });
        
        // Test voice button
        testVoiceBtn.addEventListener('click', testVoice);
        
        // Close modal buttons
        closeCallBtn.addEventListener('click', closeCallModal);
        modalCloseBtn.addEventListener('click', closeCallModal);
        
        // Close modal ketika klik di luar
        callModal.addEventListener('click', function(e) {
            if (e.target === callModal) {
                closeCallModal();
            }
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', function(e) {
            // Spasi untuk panggil antrian
            if (e.code === 'Space' && !e.target.matches('input, select, textarea')) {
                e.preventDefault();
                callNextQueue();
            }
            
            // R untuk ulangi panggilan
            if (e.code === 'KeyR' && e.ctrlKey) {
                e.preventDefault();
                repeatLastCall();
            }
            
            // N untuk antrian berikutnya
            if (e.code === 'KeyN' && e.ctrlKey) {
                e.preventDefault();
                skipToNext();
            }
            
            // ESC untuk tutup modal
            if (e.code === 'Escape') {
                closeCallModal();
            }
        });
    }
    
    // Inisialisasi aplikasi
    init();
});