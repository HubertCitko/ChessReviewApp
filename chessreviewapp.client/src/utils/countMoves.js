export const countMoves = (movesClassification) => {
    const whiteMoves = {
        book: 0, great: 0, best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0
    };

    const blackMoves = {
        book: 0, great: 0, best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0
    };

    if (!movesClassification || movesClassification.length === 0) {
        return { whiteMoves, blackMoves };
    }
    movesClassification.forEach((move, index) => {
        if (move && move.classification) {
            const classification = move.classification.toLowerCase();

            const isWhiteMove = index % 2 === 0;

            const targetDictionary = isWhiteMove ? whiteMoves : blackMoves;

            if (classification in targetDictionary) {
                targetDictionary[classification] += 1;
            }
        }
    });

    return { whiteMoves, blackMoves };
};