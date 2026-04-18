document.addEventListener('DOMContentLoaded', () => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';

    // --- TRANSLATIONS ---
    const translations = {
        tr: {
            appTitle: "PDF Edit & Convert to Word",
            appDesc: "PDF dosyalarınızı düzenleyin veya Word belgesine çevirin.",
            editTitle: "PDF Düzenle",
            editDesc: "Metin ekle, çizim yap, vurgula ve düzenle.",
            convertTitle: "PDF'den Word'e",
            convertDesc: "PDF dosyalarını düzenlenebilir Word belgesine çevir.",
            back: "Geri",
            savePdf: "PDF İndir",
            sendToConvert: "Word'e Çevir",
            dragDropTitle: "PDF'i buraya sürükleyin",
            dragDropDesc: "veya dosya seçmek için tıklayın",
            convertHeader: "PDF'den Word'e",
            convertSubHeader: "Dönüştürmek istediğiniz dosyaları seçin",
            newFiles: "Yeni Dosyalar Dönüştür",
            converting: "Dönüştürülüyor...",
            wordBtn: "Word'e Dönüştür",
            cancel: "İptal Et",
            cancelling: "Durduruluyor...",
            successAll: "Tüm dosyalar başarıyla dönüştürüldü!",
            error: "Hata!",
            cancelledMsg: "İşlem iptal edildi.",
            page: "Sayfa",
            newPdf: "Yeni PDF"
        },
        en: {
            appTitle: "PDF Edit & Convert to Word",
            appDesc: "Edit your PDF files or convert them to Word documents.",
            editTitle: "Edit PDF",
            editDesc: "Add text, draw, highlight and organize.",
            convertTitle: "PDF to Word",
            convertDesc: "Convert PDF files to editable Word documents.",
            back: "Back",
            savePdf: "Download PDF",
            sendToConvert: "Translate to Word",
            dragDropTitle: "Drag your files here",
            dragDropDesc: "or click to select files",
            convertHeader: "PDF to Word",
            convertSubHeader: "Select files to convert",
            newFiles: "Convert New Files",
            converting: "Converting...",
            wordBtn: "Convert to Word",
            cancel: "Cancel",
            cancelling: "Stopping...",
            successAll: "All files converted successfully!",
            error: "Error!",
            cancelledMsg: "Operation cancelled.",
            page: "Page",
            newPdf: "New PDF"
        }
    };

    let currentLang = 'en';

    // --- DOM ELEMENTS (Global Access) ---
    const screens = {
        home: document.getElementById('home-screen'),
        editor: document.getElementById('editor-screen'),
        converter: document.getElementById('converter-screen')
    };

    // Editor Elements
    const editorFileInput = document.getElementById('editor-file-input');
    const editorSpace = document.getElementById('editor-workspace');
    const pdfContainer = document.getElementById('pdf-container');
    const editorUploadPrompt = document.getElementById('editor-upload-prompt');
    const colorPicker = document.getElementById('color-picker');
    const colorOptionWrapper = document.getElementById('color-option-wrapper');
    const sizeSlider = document.getElementById('size-slider');
    const toolOptionsParams = document.getElementById('tool-options-container');
    const closeFileBtn = document.getElementById('close-file-btn');
    const zoomControls = document.getElementById('zoom-controls');
    const zoomInBtn = document.getElementById('zoom-in');
    const zoomOutBtn = document.getElementById('zoom-out');
    const editorToolbar = document.getElementById('editor-toolbar');
    const editorActions = document.getElementById('editor-actions');
    const fileInfoPill = document.getElementById('file-info-pill');
    const loadNewPdfBtn = document.getElementById('load-new-pdf-btn');
    const textEraseOnlyCheckbox = document.getElementById('text-erase-only');
    const eraserTextModeWrapper = document.getElementById('eraser-text-mode');

    // Converter Elements
    const fileInput = document.getElementById('file-input');
    const dropZone = document.getElementById('drop-zone');
    const fileListElement = document.getElementById('file-list');
    const fileListContainer = document.getElementById('file-list-container');
    const convertBtn = document.getElementById('convert-btn');
    const resetBtn = document.getElementById('reset-btn');
    const statusMessage = document.getElementById('status-message');
    const loader = document.querySelector('.loader');
    const btnText = convertBtn ? convertBtn.querySelector('span') : null;

    // --- NAVIGATION & FILE SELECTION LOGIC ---

    function showScreen(screenName) {
        Object.values(screens).forEach(el => {
            if (el) {
                el.classList.remove('active', 'hidden');
                el.classList.add('hidden');
            }
        });
        if (screens[screenName]) {
            screens[screenName].classList.remove('hidden');
            setTimeout(() => screens[screenName].classList.add('active'), 10);
        }

        if (screenName !== 'editor') {
            if (zoomControls) zoomControls.classList.add('hidden');
        }
        // Scroll to top when switching screens
        window.scrollTo(0, 0);
    }

    // HOME SCREEN CARD CLICKS
    document.getElementById('card-edit').addEventListener('click', () => {
        showScreen('editor');
    });

    document.getElementById('card-convert').addEventListener('click', () => {
        showScreen('converter');
    });

    // BACK BUTTONS
    document.getElementById('editor-back').addEventListener('click', () => showScreen('home'));
    document.getElementById('converter-back').addEventListener('click', () => showScreen('home'));

    // --- LANGUAGE SWITCHING ---
    const langBtns = {
        tr: document.getElementById('lang-tr'),
        en: document.getElementById('lang-en')
    };

    function setLanguage(lang) {
        currentLang = lang;
        Object.values(langBtns).forEach(btn => btn.classList.remove('active'));
        langBtns[lang].classList.add('active');
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (translations[lang][key]) {
                el.innerText = translations[lang][key];
            }
        });
    }

    langBtns.tr.addEventListener('click', () => setLanguage('tr'));
    langBtns.en.addEventListener('click', () => setLanguage('en'));
    setLanguage('en');


    // ============================================
    //         EDITOR LOGIC 
    // ============================================
    let currentPdfDoc = null;
    let currentFileBytes = null;
    let editPages = [];
    let activeTool = 'cursor';
    let lastModifiedPageIndex = -1;
    let currentZoom = 1.0;

    // Per-tool settings (each tool remembers its own color and size)
    const toolSettings = {
        pen: { color: '#000000', size: 2 },
        highlighter: { color: '#ffff00', size: 3 },
        eraser: { size: 8, textOnly: false }, // textOnly: only erase text elements
        text: { color: '#000000', size: 2 }
    };

    // Helper functions to get current tool settings
    function getCurrentColor() {
        return toolSettings[activeTool]?.color || '#000000';
    }

    function getCurrentSize() {
        return toolSettings[activeTool]?.size || 2;
    }

    // Editor File Input Handler
    editorFileInput.addEventListener('change', (e) => {
        if (e.target.files[0]) {
            loadPdfToEditor(e.target.files[0]);
        }
    });

    if (editorUploadPrompt) {
        editorUploadPrompt.addEventListener('click', () => editorFileInput.click());
    }

    // Load New PDF Button
    if (loadNewPdfBtn) {
        loadNewPdfBtn.addEventListener('click', () => editorFileInput.click());
    }

    // Tools Selection
    let lastClickedTool = null;

    document.querySelectorAll('.tool-btn').forEach(btn => {
        if (btn.classList.contains('mini-btn')) return;

        btn.addEventListener('click', () => {
            const clickedTool = btn.id.replace('tool-', '');
            const isSettableTool = ['pen', 'highlighter', 'eraser', 'text'].includes(clickedTool);

            // Toggle: if same tool clicked and panel visible, close and ACTIVATE tool
            if (isSettableTool && lastClickedTool === clickedTool && toolOptionsParams.classList.contains('visible')) {
                toolOptionsParams.classList.remove('visible');
                activeTool = clickedTool; // Activate for drawing!
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                pdfContainer.classList.add('drawing-mode');

                if (clickedTool === 'eraser') {
                    pdfContainer.classList.add('eraser-mode');
                    pdfContainer.classList.remove('text-mode');
                    setTimeout(() => updateEraserCursor(), 50);
                } else if (clickedTool === 'text') {
                    pdfContainer.classList.add('text-mode');
                    pdfContainer.classList.remove('eraser-mode');
                    clearEraserCursor(); // Clear eraser cursor
                } else {
                    pdfContainer.classList.remove('eraser-mode');
                    pdfContainer.classList.remove('text-mode');
                    clearEraserCursor(); // Clear eraser cursor
                }
                return;
            }

            lastClickedTool = isSettableTool ? clickedTool : null;

            // Load settings
            if (toolSettings[clickedTool]) {
                if (toolSettings[clickedTool].color) {
                    colorPicker.value = toolSettings[clickedTool].color;
                    if (colorOptionWrapper) colorOptionWrapper.style.display = 'flex';
                } else {
                    if (colorOptionWrapper) colorOptionWrapper.style.display = 'none';
                }
                sizeSlider.value = toolSettings[clickedTool].size;
            }

            // Show/hide text-erase checkbox for eraser only
            if (clickedTool === 'eraser' && eraserTextModeWrapper) {
                eraserTextModeWrapper.style.display = 'flex';
                // Load saved checkbox state
                if (textEraseOnlyCheckbox) {
                    textEraseOnlyCheckbox.checked = toolSettings.eraser.textOnly || false;
                }
            } else if (eraserTextModeWrapper) {
                eraserTextModeWrapper.style.display = 'none';
            }

            // Open panel
            if (isSettableTool) {
                const toolbar = document.querySelector('.editor-toolbar');
                if (toolbar) {
                    const toolbarRect = toolbar.getBoundingClientRect();
                    const btnRect = btn.getBoundingClientRect();
                    const relativeTop = btnRect.top - toolbarRect.top;
                    if (toolOptionsParams) {
                        toolOptionsParams.style.top = `${relativeTop}px`;
                        toolOptionsParams.classList.add('visible');
                    }
                }

                // Switch to cursor for settings
                activeTool = 'cursor';
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                document.getElementById('tool-cursor').classList.add('active');
                pdfContainer.classList.remove('drawing-mode');
                pdfContainer.classList.remove('eraser-mode');
                pdfContainer.classList.remove('text-mode');
                clearEraserCursor(); // Clear eraser cursor
            } else {
                // Cursor clicked
                if (toolOptionsParams) toolOptionsParams.classList.remove('visible');
                activeTool = clickedTool;
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                pdfContainer.classList.remove('drawing-mode');
                pdfContainer.classList.remove('eraser-mode');
                pdfContainer.classList.remove('text-mode');
                clearEraserCursor(); // Clear eraser cursor
                lastClickedTool = null;
            }
        });
    });

    // Update tool settings when color/size changes
    colorPicker.addEventListener('change', (e) => {
        if (toolSettings[activeTool] && toolSettings[activeTool].hasOwnProperty('color')) {
            toolSettings[activeTool].color = e.target.value;
        }
    });

    sizeSlider.addEventListener('input', (e) => {
        if (toolSettings[activeTool]) {
            toolSettings[activeTool].size = parseInt(e.target.value);
            // Update eraser cursor size dynamically
            if (activeTool === 'eraser') {
                updateEraserCursor();
            }
        }
    });

    // Save text-erase-only checkbox state
    if (textEraseOnlyCheckbox) {
        textEraseOnlyCheckbox.addEventListener('change', (e) => {
            toolSettings.eraser.textOnly = e.target.checked;
            console.log('Text-only mode set to:', e.target.checked);
        });
    }

    // Function to update eraser cursor based on size
    function updateEraserCursor() {
        const eraserSize = getCurrentSize();
        // Cursor size should match the actual eraser line width (size * 8)
        const cursorRadius = eraserSize * 4; // Half of line width for visual accuracy
        const cursorDiameter = cursorRadius * 2;

        const svgCursor = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="${cursorDiameter}" height="${cursorDiameter}"><circle cx="${cursorRadius}" cy="${cursorRadius}" r="${cursorRadius - 1}" fill="rgba(255,255,255,0.3)" stroke="black" stroke-width="1"/></svg>`;

        // Apply cursor to all drawing canvases
        const canvases = pdfContainer.querySelectorAll('.drawing-canvas');
        canvases.forEach(canvas => {
            canvas.style.cursor = `url('${svgCursor}') ${cursorRadius} ${cursorRadius}, auto`;
        });
    }

    // Function to clear custom eraser cursor
    function clearEraserCursor() {
        const canvases = pdfContainer.querySelectorAll('.drawing-canvas');
        canvases.forEach(canvas => {
            canvas.style.cursor = ''; // Remove inline cursor, let CSS take over
        });
    }

    // ZOOM LOGIC
    if (zoomInBtn && zoomOutBtn) {
        zoomInBtn.addEventListener('click', () => updateZoom(0.1));
        zoomOutBtn.addEventListener('click', () => updateZoom(-0.1));
    }

    function updateZoom(delta) {
        if (!currentPdfDoc) return; // Only if loaded
        currentZoom = Math.max(0.5, Math.min(2.5, currentZoom + delta));

        pdfContainer.style.transformOrigin = 'top center';
        pdfContainer.style.transform = `scale(${currentZoom})`;
        pdfContainer.style.marginBottom = `${(currentZoom - 1) * pdfContainer.clientHeight}px`;
    }

    // HISTORY (Undo/Redo)
    const btnUndo = document.getElementById('btn-undo');
    const btnRedo = document.getElementById('btn-redo');

    if (btnUndo) btnUndo.addEventListener('click', () => performUndo());
    if (btnRedo) btnRedo.addEventListener('click', () => performRedo());

    function saveState(pageIndex) {
        if (!editPages[pageIndex]) return;
        const pageData = editPages[pageIndex];

        const drawingCanvasState = pageData.drawingCanvas.toDataURL();
        const pdfCanvasState = pageData.pdfCanvas ? pageData.pdfCanvas.toDataURL() : null;

        const textState = pageData.texts.map(t => ({
            id: t.id,
            content: t.innerText,
            x: t.style.left,
            y: t.style.top,
            color: t.style.color,
            fontSize: t.style.fontSize
        }));

        const fullState = {
            drawingImage: drawingCanvasState,
            pdfImage: pdfCanvasState,
            texts: textState
        };

        pageData.history.push(fullState);
        pageData.redoStack = [];
        if (pageData.history.length > 20) pageData.history.shift();
    }

    function performUndo() {
        if (lastModifiedPageIndex === -1 || !editPages[lastModifiedPageIndex]) return;
        const pageData = editPages[lastModifiedPageIndex];
        if (pageData.history.length === 0) return;

        const currentDrawingCanvas = pageData.drawingCanvas.toDataURL();
        const currentPdfCanvas = pageData.pdfCanvas ? pageData.pdfCanvas.toDataURL() : null;
        const currentTexts = pageData.texts.map(t => ({
            content: t.innerText,
            x: t.style.left,
            y: t.style.top,
            color: t.style.color,
            fontSize: t.style.fontSize
        }));

        pageData.redoStack.push({
            drawingImage: currentDrawingCanvas,
            pdfImage: currentPdfCanvas,
            texts: currentTexts
        });

        const prevState = pageData.history.pop();
        restorePage(pageData, prevState);
    }

    function performRedo() {
        if (lastModifiedPageIndex === -1 || !editPages[lastModifiedPageIndex]) return;
        const pageData = editPages[lastModifiedPageIndex];
        if (pageData.redoStack.length === 0) return;

        const currentDrawingCanvas = pageData.drawingCanvas.toDataURL();
        const currentPdfCanvas = pageData.pdfCanvas ? pageData.pdfCanvas.toDataURL() : null;
        const currentTexts = pageData.texts.map(t => ({
            content: t.innerText,
            x: t.style.left,
            y: t.style.top,
            color: t.style.color,
            fontSize: t.style.fontSize
        }));

        pageData.history.push({
            drawingImage: currentDrawingCanvas,
            pdfImage: currentPdfCanvas,
            texts: currentTexts
        });

        const nextState = pageData.redoStack.pop();
        restorePage(pageData, nextState);
    }

    function restorePage(pageData, state) {
        // Reset composite operations to normal mode (eraser sets it to destination-out)
        pageData.drawCtx.globalCompositeOperation = 'source-over';
        if (pageData.pdfCtx) {
            pageData.pdfCtx.globalCompositeOperation = 'source-over';
        }

        // Restore drawing canvas
        if (state.drawingImage || state.image) {
            const drawingImg = new Image();
            drawingImg.src = state.drawingImage || state.image; // backward compatibility
            drawingImg.onload = () => {
                pageData.drawCtx.globalCompositeOperation = 'source-over';
                pageData.drawCtx.clearRect(0, 0, pageData.width, pageData.height);
                pageData.drawCtx.drawImage(drawingImg, 0, 0);
            };
        } else {
            // If no drawing state, clear the canvas
            pageData.drawCtx.clearRect(0, 0, pageData.width, pageData.height);
        }

        // Restore PDF canvas if state has it
        if (state.pdfImage && pageData.pdfCtx) {
            const pdfImg = new Image();
            pdfImg.src = state.pdfImage;
            pdfImg.onload = () => {
                pageData.pdfCtx.globalCompositeOperation = 'source-over';
                pageData.pdfCtx.clearRect(0, 0, pageData.width, pageData.height);
                pageData.pdfCtx.drawImage(pdfImg, 0, 0);
            };
        }
        // If no pdfImage in state (shouldn't happen with new saves), keep PDF as is

        const wrapper = pdfContainer.children[pageData.pageIndex];
        pageData.texts.forEach(el => el.remove());
        pageData.texts = [];

        state.texts.forEach(tData => {
            if (!tData.content.trim()) return;
            const div = document.createElement('div');
            div.contentEditable = true;
            div.className = 'text-layer-input';
            div.style.left = tData.x;
            div.style.top = tData.y;
            div.style.color = tData.color;
            div.style.fontSize = tData.fontSize;
            div.innerText = tData.content;

            div.addEventListener('blur', () => {
                if (!div.innerText.trim()) {
                    setTimeout(() => {
                        div.remove();
                        const idx = pageData.texts.indexOf(div);
                        if (idx > -1) pageData.texts.splice(idx, 1);
                    }, 2000);
                }
            });

            wrapper.appendChild(div);
            pageData.texts.push(div);
        });
    }

    if (closeFileBtn) {
        closeFileBtn.addEventListener('click', () => {
            currentPdfDoc = null;
            currentFileBytes = null;
            editPages = [];
            pdfContainer.innerHTML = '';
            pdfContainer.classList.add('hidden');
            if (editorUploadPrompt) editorUploadPrompt.classList.remove('hidden');
            if (zoomControls) zoomControls.classList.add('hidden');
            if (editorToolbar) editorToolbar.classList.add('hidden');
            if (editorActions) editorActions.classList.add('hidden');
            if (fileInfoPill) fileInfoPill.classList.add('hidden');
            if (loadNewPdfBtn) loadNewPdfBtn.classList.add('hidden');
            editorFileInput.value = '';
            document.getElementById('editor-filename').textContent = 'Dosya Adı';

            document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
            document.getElementById('tool-cursor').classList.add('active');
            activeTool = 'cursor';
            pdfContainer.classList.remove('drawing-mode');
            if (toolOptionsParams) toolOptionsParams.classList.remove('visible');

            currentZoom = 1.0;
            pdfContainer.style.transform = 'scale(1)';
        });
    }

    if (editorSpace) {
        editorSpace.addEventListener('dragover', (e) => e.preventDefault());
        editorSpace.addEventListener('drop', (e) => {
            e.preventDefault();
            if (e.dataTransfer.files[0] && e.dataTransfer.files[0].type === 'application/pdf') {
                loadPdfToEditor(e.dataTransfer.files[0]);
            }
        });
    }

    async function loadPdfToEditor(file) {
        try {
            document.getElementById('editor-filename').textContent = file.name;
            currentFileBytes = await file.arrayBuffer();
            const loadingTask = pdfjsLib.getDocument({ data: currentFileBytes.slice(0) });
            currentPdfDoc = await loadingTask.promise;

            await renderEditorPages();
            if (editorUploadPrompt) editorUploadPrompt.classList.add('hidden');
            if (zoomControls) zoomControls.classList.remove('hidden');
            if (editorToolbar) editorToolbar.classList.remove('hidden');
            if (editorActions) editorActions.classList.remove('hidden');
            if (fileInfoPill) fileInfoPill.classList.remove('hidden');
            if (loadNewPdfBtn) loadNewPdfBtn.classList.remove('hidden');
            if (pdfContainer) pdfContainer.classList.remove('hidden');
        } catch (e) {
            console.error(e);
            alert("Error loading PDF: " + e.message);
        }
    }

    async function renderEditorPages() {
        pdfContainer.innerHTML = '';
        editPages = [];

        for (let i = 1; i <= currentPdfDoc.numPages; i++) {
            const page = await currentPdfDoc.getPage(i);
            const viewport = page.getViewport({ scale: 1.5 });

            const wrapper = document.createElement('div');
            wrapper.className = 'pdf-page-wrapper';
            wrapper.style.width = `${viewport.width}px`;
            wrapper.style.height = `${viewport.height}px`;

            const pdfCanvas = document.createElement('canvas');
            pdfCanvas.className = 'pdf-canvas';
            pdfCanvas.width = viewport.width;
            pdfCanvas.height = viewport.height;
            const pdfCtx = pdfCanvas.getContext('2d');

            await page.render({ canvasContext: pdfCtx, viewport }).promise;

            const drawingCanvas = document.createElement('canvas');
            drawingCanvas.className = 'drawing-canvas';
            drawingCanvas.width = viewport.width;
            drawingCanvas.height = viewport.height;
            const drawCtx = drawingCanvas.getContext('2d');

            wrapper.appendChild(pdfCanvas);
            wrapper.appendChild(drawingCanvas);
            pdfContainer.appendChild(wrapper);

            const emptyDrawingState = drawingCanvas.toDataURL();
            const initialPdfState = pdfCanvas.toDataURL();
            editPages.push({
                pageIndex: i - 1,
                width: viewport.width,
                height: viewport.height,
                pdfCanvas: pdfCanvas,
                pdfCtx: pdfCtx,
                drawingCanvas: drawingCanvas,
                drawCtx: drawCtx,
                paths: [],
                texts: [],
                history: [{ drawingImage: emptyDrawingState, pdfImage: initialPdfState, texts: [] }],
                redoStack: []
            });

            setupDrawingEvents(drawingCanvas, drawCtx, i);
        }
    }

    function setupDrawingEvents(canvas, ctx, pageNum) {
        let isDrawing = false;
        let lastX = 0;
        let lastY = 0;
        const pageIndex = pageNum - 1;

        canvas.addEventListener('mousedown', (e) => {
            if (activeTool === 'text') {
                activeTextTool(e.offsetX, e.offsetY, pageIndex);
                return;
            }
            if (activeTool === 'cursor') return;

            isDrawing = true;
            [lastX, lastY] = [e.offsetX, e.offsetY];
            lastModifiedPageIndex = pageIndex;

            saveState(pageIndex);

            window.addEventListener('mousemove', handleGlobalMove);
            window.addEventListener('mouseup', handleGlobalUp);
        });

        function handleGlobalMove(e) {
            if (!isDrawing) return;
            // Safety check: if mouse button is not pressed (e.g. lost focus), stop drawing
            if (e.buttons !== 1) {
                handleGlobalUp();
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;

            const x = (e.clientX - rect.left) * scaleX;
            const y = (e.clientY - rect.top) * scaleY;

            draw(x, y, ctx);
        }

        function handleGlobalUp() {
            isDrawing = false;
            window.removeEventListener('mousemove', handleGlobalMove);
            window.removeEventListener('mouseup', handleGlobalUp);
        }

        function draw(x, y, context) {
            context.lineJoin = 'round';
            context.lineCap = 'round';
            context.beginPath();
            context.moveTo(lastX, lastY);
            context.lineTo(x, y);

            if (activeTool === 'pen') {
                context.globalCompositeOperation = 'source-over';
                context.strokeStyle = getCurrentColor();
                context.lineWidth = getCurrentSize();
                context.globalAlpha = 1;
            } else if (activeTool === 'highlighter') {
                context.globalCompositeOperation = 'source-over';
                context.strokeStyle = getCurrentColor();
                context.lineWidth = getCurrentSize() * 6;
                context.globalAlpha = 0.5;
            } else if (activeTool === 'eraser') {
                const pageData = editPages[pageIndex];

                if (toolSettings.eraser.textOnly) {
                    // Checkbox CHECKED: "Sadece Eklenenler" - Only erase user-added content
                    context.globalCompositeOperation = 'destination-out';
                    context.strokeStyle = 'rgba(0,0,0,1)';
                    context.lineWidth = getCurrentSize() * 8;
                    context.globalAlpha = 1;
                } else {
                    // Checkbox UNCHECKED: Erase EVERYTHING (user additions + PDF content)
                    context.globalCompositeOperation = 'destination-out';
                    context.strokeStyle = 'rgba(0,0,0,1)';
                    context.lineWidth = getCurrentSize() * 8;
                    context.globalAlpha = 1;

                    // ALSO erase from PDF canvas
                    if (pageData && pageData.pdfCtx) {
                        pageData.pdfCtx.globalCompositeOperation = 'destination-out';
                        pageData.pdfCtx.lineJoin = 'round';
                        pageData.pdfCtx.lineCap = 'round';
                        pageData.pdfCtx.lineWidth = getCurrentSize() * 8;
                        pageData.pdfCtx.globalAlpha = 1;
                        pageData.pdfCtx.beginPath();
                        pageData.pdfCtx.moveTo(lastX, lastY);
                        pageData.pdfCtx.lineTo(x, y);
                        pageData.pdfCtx.stroke();
                    }
                }

                // Always delete text elements
                if (pageData && pageData.texts) {
                    for (let i = pageData.texts.length - 1; i >= 0; i--) {
                        const textEl = pageData.texts[i];
                        const textX = parseFloat(textEl.style.left) || 0;
                        const textY = parseFloat(textEl.style.top) || 0;
                        const textWidth = textEl.offsetWidth;
                        const textHeight = textEl.offsetHeight;

                        const eraserRadius = getCurrentSize() * 4;
                        if (x >= textX - eraserRadius && x <= textX + textWidth + eraserRadius &&
                            y >= textY - eraserRadius && y <= textY + textHeight + eraserRadius) {
                            textEl.remove();
                            pageData.texts.splice(i, 1);
                        }
                    }
                }
            }

            context.stroke();
            [lastX, lastY] = [x, y];
        }
    }

    function activeTextTool(x, y, pageIndex) {
        saveState(pageIndex);
        lastModifiedPageIndex = pageIndex;

        const wrapper = pdfContainer.children[pageIndex];
        const input = document.createElement('div');
        input.contentEditable = true;
        input.className = 'text-layer-input';
        input.style.left = x + 'px';
        input.style.top = y + 'px';
        input.style.color = getCurrentColor();
        input.style.fontSize = (getCurrentSize() * 5 + 10) + 'px';

        input.addEventListener('blur', () => {
            if (!input.innerText.trim()) {
                setTimeout(() => {
                    if (document.body.contains(input)) {
                        input.remove();
                        const idx = editPages[pageIndex].texts.indexOf(input);
                        if (idx > -1) editPages[pageIndex].texts.splice(idx, 1);
                    }
                }, 2000);
            }
        });

        wrapper.appendChild(input);
        setTimeout(() => input.focus(), 0);
        editPages[pageIndex].texts.push(input);
    }

    document.getElementById('save-pdf-btn').addEventListener('click', async () => {
        const modifiedPdfBytes = await createModifiedPdf();
        downloadBlob(modifiedPdfBytes, 'edited.pdf', 'application/pdf');
    });

    document.getElementById('send-to-convert-btn').addEventListener('click', async () => {
        const modifiedPdfBytes = await createModifiedPdf();
        const file = new File([modifiedPdfBytes], "edited_for_word.pdf", { type: "application/pdf" });
        window.filesToConvert = [file];
        showScreen('converter');
        updateUI();
    });

    async function createModifiedPdf() {
        const { PDFDocument, rgb } = PDFLib;
        const pdfDoc = await PDFDocument.load(currentFileBytes);
        const pages = pdfDoc.getPages();

        for (let i = 0; i < pages.length; i++) {
            const pageData = editPages[i];
            const pdfPage = pages[i];
            const { width, height } = pdfPage.getSize();

            const canvasDataUrl = pageData.drawingCanvas.toDataURL('image/png');
            const drawingImage = await pdfDoc.embedPng(canvasDataUrl);

            pdfPage.drawImage(drawingImage, {
                x: 0,
                y: 0,
                width: width,
                height: height
            });

            const scaleFactor = pageData.drawingCanvas.width / width;

            for (const textDiv of pageData.texts) {
                if (!textDiv.innerText.trim()) continue;

                let contentX = parseFloat(textDiv.style.left);
                let contentY = parseFloat(textDiv.style.top);

                if (isNaN(contentX)) contentX = 0;
                if (isNaN(contentY)) contentY = 0;

                const pdfX = contentX / scaleFactor;
                const pdfY = height - (contentY / scaleFactor) - (12);

                pdfPage.drawText(textDiv.innerText, {
                    x: pdfX,
                    y: pdfY,
                    size: 12,
                    color: rgb(0, 0, 0)
                });
            }
        }
        return await pdfDoc.save();
    }

    function downloadBlob(data, fileName, mimeType) {
        const blob = new Blob([data], { type: mimeType });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { document.body.removeChild(a); window.URL.revokeObjectURL(url); }, 100);
    }

    // ============================================
    //         CONVERTER LOGIC 
    // ============================================

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleConverterFiles(e.target.files);
        }
    });

    if (dropZone) {
        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            handleConverterFiles(e.dataTransfer.files);
        });
    }

    window.filesToConvert = [];
    let isConverting = false;
    let shouldCancel = false;

    function handleConverterFiles(files) {
        let newAdded = false;
        Array.from(files).forEach(file => {
            if (file.type === 'application/pdf') {
                if (!window.filesToConvert.some(f => f.name === file.name)) {
                    window.filesToConvert.push(file);
                    newAdded = true;
                }
            }
        });
        if (newAdded) updateUI();
    }

    function updateUI() {
        if (!fileListElement) return;
        fileListElement.innerHTML = '';
        if (window.filesToConvert.length === 0) {
            fileListContainer.classList.add('hidden');
            dropZone.classList.remove('hidden');
            convertBtn.disabled = true;
        } else {
            dropZone.classList.add('hidden');
            fileListContainer.classList.remove('hidden');
            convertBtn.disabled = false;

            window.filesToConvert.forEach((file, idx) => {
                const li = document.createElement('li');
                li.className = 'file-item';
                li.innerHTML = `
                    <div class="file-item-left">
                        <span class="file-name">${file.name}</span>
                        <span class="file-size">${(file.size / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                    <div class="file-item-right">
                        <span class="file-status" id="status-${idx}"></span>
                        <button class="icon-btn remove-btn" onclick="removeConverterFile(${idx})">&times;</button>
                    </div>
                `;
                fileListElement.appendChild(li);
            });
        }
    }

    window.removeConverterFile = (index) => {
        window.filesToConvert.splice(index, 1);
        updateUI();
    };

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            window.filesToConvert = [];
            updateUI();
            resetBtn.classList.add('hidden');
            convertBtn.classList.remove('hidden');
            statusMessage.textContent = '';
            fileInput.value = '';
            isConverting = false;
            shouldCancel = false;
            convertBtn.classList.remove('cancel-mode');
            if (btnText) btnText.textContent = translations[currentLang].wordBtn;
        });
    }

    if (convertBtn) {
        convertBtn.addEventListener('click', async () => {
            if (window.filesToConvert.length === 0) return;

            if (isConverting) {
                shouldCancel = true;
                if (btnText) btnText.textContent = translations[currentLang].cancelling;
                convertBtn.disabled = true;
                return;
            }

            isConverting = true;
            shouldCancel = false;
            convertBtn.classList.add('cancel-mode');
            if (btnText) btnText.textContent = translations[currentLang].cancel;
            if (loader) loader.classList.remove('hidden');

            let successCount = 0;
            let cancelled = false;

            for (let i = 0; i < window.filesToConvert.length; i++) {
                if (shouldCancel) { cancelled = true; break; }
                const file = window.filesToConvert[i];
                setFileStatus(i, 'converting', translations[currentLang].converting);

                try {
                    await convertPdfToDocxFullPage(file, i);
                    if (shouldCancel) {
                        setFileStatus(i, 'error', translations[currentLang].cancelledMsg);
                        cancelled = true; break;
                    }
                    setFileStatus(i, 'done', '✓');
                    successCount++;
                } catch (err) {
                    console.error(err);
                    setFileStatus(i, 'error', translations[currentLang].error);
                }
            }

            resetConversionState(successCount, cancelled);
        });
    }

    function setFileStatus(idx, type, msg) {
        const el = document.getElementById(`status-${idx}`);
        if (el) {
            el.className = `file-status status-${type}`;
            el.textContent = msg;
        }
    }

    function resetConversionState(successCount, cancelled) {
        isConverting = false;
        shouldCancel = false;
        convertBtn.classList.remove('cancel-mode');
        convertBtn.disabled = false;
        if (loader) loader.classList.add('hidden');

        const t = translations[currentLang];

        if (successCount === window.filesToConvert.length) {
            if (btnText) btnText.textContent = t.wordBtn;
            showStatus(t.successAll, 'success');
            setTimeout(() => showStatus('', ''), 3000);
            convertBtn.classList.add('hidden');
            resetBtn.classList.remove('hidden');
        } else if (cancelled) {
            if (btnText) btnText.textContent = t.wordBtn;
            showStatus(t.cancelledMsg, 'error');
            setTimeout(() => showStatus('', ''), 3000);
        } else {
            if (btnText) btnText.textContent = t.wordBtn;
            if (successCount > 0) {
                convertBtn.classList.add('hidden');
                resetBtn.classList.remove('hidden');
            }
        }
    }

    function showStatus(msg, type) {
        if (statusMessage) {
            statusMessage.textContent = msg;
            statusMessage.className = `status-message ${type}`;
        }
    }

    async function convertPdfToDocxFullPage(file, fileIndex) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const pageImages = [];
        const RENDER_SCALE = 2.5;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            if (shouldCancel) return;
            const el = document.getElementById(`status-${fileIndex}`);
            if (el) el.textContent = `${translations[currentLang].converting} (${pageNum}/${pdf.numPages})`;

            const page = await pdf.getPage(pageNum);
            const viewport = page.getViewport({ scale: RENDER_SCALE });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport }).promise;
            pageImages.push({ data: canvas.toDataURL('image/png').split(',')[1] });
        }

        if (shouldCancel) return;
        const IMAGE_WIDTH_PX = Math.round(20.16 * 37.7953);
        const IMAGE_HEIGHT_PX = Math.round(28.7 * 37.7953);

        const children = [];
        for (let i = 0; i < pageImages.length; i++) {
            const img = pageImages[i];
            const pChildren = [
                new docx.ImageRun({
                    data: Uint8Array.from(atob(img.data), c => c.charCodeAt(0)),
                    transformation: { width: IMAGE_WIDTH_PX, height: IMAGE_HEIGHT_PX },
                    type: 'png'
                })
            ];
            if (i < pageImages.length - 1) pChildren.push(new docx.PageBreak());
            children.push(new docx.Paragraph({ children: pChildren, spacing: { after: 0, before: 0 }, alignment: docx.AlignmentType.CENTER }));
        }

        const doc = new docx.Document({
            sections: [{ properties: { page: { size: { width: 11900, height: 16840 }, margin: { top: 283, right: 238, bottom: 283, left: 238 } } }, children: children }]
        });
        const blob = await docx.Packer.toBlob(doc);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name.replace('.pdf', '') + '.docx';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
});
