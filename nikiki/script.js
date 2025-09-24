// Основной класс игры в шашки
class CheckersGame {
    constructor() {
        this.board = [];
        this.currentPlayer = 'human';
        this.selectedChecker = null;
        this.possibleMoves = [];
        this.gameActive = false;
        this.difficulty = 'easy';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderDifficultySelection();
    }

    setupEventListeners() {
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.difficulty = e.currentTarget.dataset.level;
                this.startGame();
            });
        });

        document.querySelector('.back-btn').addEventListener('click', () => {
            this.showDifficultySelection();
        });

        document.querySelector('.restart-btn').addEventListener('click', () => {
            this.startGame();
        });
    }

    renderDifficultySelection() {
        document.querySelector('.difficulty-section').classList.remove('hidden');
        document.querySelector('.game-section').classList.add('hidden');
    }

    showDifficultySelection() {
        this.renderDifficultySelection();
        this.gameActive = false;
    }

    startGame() {
        document.querySelector('.difficulty-section').classList.add('hidden');
        document.querySelector('.game-section').classList.remove('hidden');
        
        document.getElementById('current-level').textContent = 
            this.difficulty === 'easy' ? 'Новичок' : 
            this.difficulty === 'medium' ? 'Любитель' : 'Эксперт';

        this.initializeBoard();
        this.renderBoard();
        this.gameActive = true;
        this.currentPlayer = 'human';
        this.updateStatus('Твой ход! Выбери шашку.');
    }

    initializeBoard() {
        this.board = [];
        
        // Создаем пустую доску 8x8
        for (let row = 0; row < 8; row++) {
            this.board[row] = [];
            for (let col = 0; col < 8; col++) {
                this.board[row][col] = null;
            }
        }

        // Расставляем шашки правильно (только на черных клетках)
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 8; col++) {
                if ((row + col) % 2 === 1) {  // Только черные клетки
                    this.board[row][col] = { type: 'computer', king: false };
                }
            }
        }

        for (let row = 5; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if ((row + col) % 2 === 1) {  // Только черные клетки
                    this.board[row][col] = { type: 'human', king: false };
                }
            }
        }
    }

    renderBoard() {
        const boardElement = document.getElementById('game-board');
        boardElement.innerHTML = '';

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const cell = document.createElement('div');
                cell.className = `cell ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                cell.dataset.row = row;
                cell.dataset.col = col;

                const checker = this.board[row][col];
                if (checker) {
                    const checkerElement = document.createElement('div');
                    checkerElement.className = `checker ${checker.type} ${checker.king ? 'king' : ''}`;
                    cell.appendChild(checkerElement);
                }

                cell.addEventListener('click', () => this.handleCellClick(row, col));
                boardElement.appendChild(cell);
            }
        }

        // Подсвечиваем возможные ходы если есть выбранная шашка
        if (this.selectedChecker) {
            this.highlightPossibleMoves();
        }
    }

    handleCellClick(row, col) {
        if (!this.gameActive || this.currentPlayer !== 'human') return;

        const checker = this.board[row][col];

        // Если кликнули на свою шашку - выбираем ее
        if (checker && checker.type === 'human') {
            this.selectChecker(row, col);
        }
        // Если кликнули на пустую клетку и есть выбранная шашка - пытаемся сделать ход
        else if (this.selectedChecker) {
            this.tryMakeMove(row, col);
        }
    }

    selectChecker(row, col) {
        this.clearSelection();
        this.selectedChecker = { row, col };
        
        // Подсвечиваем выбранную шашку
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        cell.classList.add('selected');

        // Получаем возможные ходы
        this.possibleMoves = this.getPossibleMoves(row, col);
        this.highlightPossibleMoves();
    }

    tryMakeMove(toRow, toCol) {
        if (!this.selectedChecker) return;

        const { row: fromRow, col: fromCol } = this.selectedChecker;
        
        // Проверяем, является ли ход допустимым
        const move = this.possibleMoves.find(m => m.toRow === toRow && m.toCol === toCol);
        if (!move) return;

        // Выполняем ход
        this.executeMove(fromRow, fromCol, toRow, toCol, move.capture);
    }

    executeMove(fromRow, fromCol, toRow, toCol, isCapture) {
        const checker = this.board[fromRow][fromCol];
        
        // Перемещаем шашку
        this.board[toRow][toCol] = checker;
        this.board[fromRow][fromCol] = null;

        // Если это взятие - удаляем шашку противника
        if (isCapture) {
            const capturedRow = (fromRow + toRow) / 2;
            const capturedCol = (fromCol + toCol) / 2;
            this.board[capturedRow][capturedCol] = null;
        }

        // Проверяем превращение в дамку
        if (!checker.king) {
            if ((checker.type === 'human' && toRow === 0) || 
                (checker.type === 'computer' && toRow === 7)) {
                checker.king = true;
            }
        }

        this.clearSelection();
        this.renderBoard();
        
        // Передаем ход другому игроку
        this.currentPlayer = 'computer';
        this.updateStatus('Ход компьютера...');

        // Компьютер делает ход с задержкой
        setTimeout(() => this.computerMove(), 1000);
    }

    getPossibleMoves(row, col) {
        const moves = [];
        const checker = this.board[row][col];
        if (!checker) return moves;

        // Сначала проверяем взятия (они обязательны)
        const captures = this.getCaptureMoves(row, col);
        if (captures.length > 0) {
            return captures;
        }

        // Обычные ходы (только если нет обязательных взятий)
        return this.getNormalMoves(row, col);
    }

    getNormalMoves(row, col) {
        const moves = [];
        const checker = this.board[row][col];
        if (!checker) return moves;

        const directions = this.getDirections(checker);
        
        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;

            if (this.isValidPosition(newRow, newCol) && 
                !this.board[newRow][newCol] &&
                this.isDarkCell(newRow, newCol)) {
                moves.push({ 
                    fromRow: row, 
                    fromCol: col, 
                    toRow: newRow, 
                    toCol: newCol, 
                    capture: false 
                });
            }
        }

        return moves;
    }

    getCaptureMoves(row, col) {
        const captures = [];
        const checker = this.board[row][col];
        if (!checker) return captures;

        const directions = this.getDirections(checker);
        
        for (const [dr, dc] of directions) {
            const jumpRow = row + dr;
            const jumpCol = col + dc;
            const landRow = row + 2 * dr;
            const landCol = col + 2 * dc;

            if (this.isValidPosition(jumpRow, jumpCol) && 
                this.isValidPosition(landRow, landCol) &&
                this.board[jumpRow][jumpCol] && 
                this.board[jumpRow][jumpCol].type !== checker.type &&
                !this.board[landRow][landCol] &&
                this.isDarkCell(landRow, landCol)) {
                
                captures.push({ 
                    fromRow: row, 
                    fromCol: col, 
                    toRow: landRow, 
                    toCol: landCol, 
                    capture: true 
                });
            }
        }

        return captures;
    }

    getDirections(checker) {
        if (checker.king) {
            return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        }
        // Человек ходит вверх, компьютер - вниз
        return checker.type === 'human' ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
    }

    computerMove() {
        if (!this.gameActive || this.currentPlayer !== 'computer') return;

        // Находим все возможные ходы компьютера
        const allMoves = [];
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const checker = this.board[row][col];
                if (checker && checker.type === 'computer') {
                    const moves = this.getPossibleMoves(row, col);
                    moves.forEach(move => {
                        allMoves.push({
                            fromRow: row,
                            fromCol: col,
                            toRow: move.toRow,
                            toCol: move.toCol,
                            capture: move.capture
                        });
                    });
                }
            }
        }

        if (allMoves.length === 0) {
            this.endGame('human');
            return;
        }

        // Предпочитаем взятия
        const captures = allMoves.filter(move => move.capture);
        const movesToUse = captures.length > 0 ? captures : allMoves;

        // Выбираем случайный ход
        const randomMove = movesToUse[Math.floor(Math.random() * movesToUse.length)];

        // Выполняем ход компьютера
        const checker = this.board[randomMove.fromRow][randomMove.fromCol];
        this.board[randomMove.toRow][randomMove.toCol] = checker;
        this.board[randomMove.fromRow][randomMove.fromCol] = null;

        // Если это взятие - удаляем шашку игрока
        if (randomMove.capture) {
            const capturedRow = (randomMove.fromRow + randomMove.toRow) / 2;
            const capturedCol = (randomMove.fromCol + randomMove.toCol) / 2;
            this.board[capturedRow][capturedCol] = null;
        }

        // Проверяем превращение в дамку
        if (!checker.king && randomMove.toRow === 7) {
            checker.king = true;
        }

        this.renderBoard();
        this.currentPlayer = 'human';
        this.updateStatus('Твой ход! Выбери шашку.');

        // Проверяем условие победы
        this.checkWinCondition();
    }

    highlightPossibleMoves() {
        this.possibleMoves.forEach(move => {
            const moveCell = document.querySelector(`[data-row="${move.toRow}"][data-col="${move.toCol}"]`);
            if (moveCell) {
                moveCell.classList.add('possible-move');
            }
        });
    }

    clearSelection() {
        document.querySelectorAll('.cell').forEach(cell => {
            cell.classList.remove('selected', 'possible-move');
        });
        this.selectedChecker = null;
        this.possibleMoves = [];
    }

    checkWinCondition() {
        let humanCount = 0;
        let computerCount = 0;

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const checker = this.board[row][col];
                if (checker) {
                    if (checker.type === 'human') humanCount++;
                    else computerCount++;
                }
            }
        }

        if (humanCount === 0) {
            this.endGame('computer');
        } else if (computerCount === 0) {
            this.endGame('human');
        }
    }

    endGame(winner) {
        this.gameActive = false;
        if (winner === 'human') {
            this.updateStatus('🎉 Поздравляю! Ты победил!');
        } else {
            this.updateStatus('💻 Компьютер выиграл. Попробуй еще раз!');
        }
    }

    updateStatus(message) {
        document.getElementById('game-status').textContent = message;
    }

    isValidPosition(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    isDarkCell(row, col) {
        return (row + col) % 2 === 1;
    }
}

// Запускаем игру когда страница загрузится
document.addEventListener('DOMContentLoaded', () => {
    new CheckersGame();
});