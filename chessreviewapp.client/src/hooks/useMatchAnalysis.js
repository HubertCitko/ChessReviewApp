import { useState, useEffect, useRef } from 'react';
import { HubConnectionBuilder } from '@microsoft/signalr';
import { openingBook, findOpening } from "@chess-openings/eco.json";

export const useMatchAnalysis = (selectedGame, rows) => {
    const [isAnalyzing, setIsAnalyzing] = useState(true);
    const [analysisProgress, setAnalysisProgress] = useState(0);
    const [currentlyAnalyzedMove, setCurrentlyAnalyzedMove] = useState('');
    const [whiteMatchAccuracy, setWhiteMatchAccuracy] = useState(0);
    const [blackMatchAccuracy, setBlackMatchAccuracy] = useState(0);
    const [whiteEstimatedRating, setWhiteEstimatedRating] = useState(null);
    const [blackEstimatedRating, setBlackEstimatedRating] = useState(null);
    const [moveClassifications, setMoveClassifications] = useState([]);

    const activeAnalysisIdRef = useRef(null);

    // SignalR connection
    useEffect(() => {
        const connection = new HubConnectionBuilder()
            .withUrl('https://localhost:7058/chesshub')
            .withAutomaticReconnect()
            .build();

        connection.start()
            .then(() => {
                connection.on('AnalysisProgress', (incomingAnaliysisId, percent, moveString) => {
                    if (incomingAnaliysisId === activeAnalysisIdRef.current) {
                        setAnalysisProgress(percent);
                        setCurrentlyAnalyzedMove(moveString);
                    }
                });
            })
            .catch(err => console.error('Connection failed: ', err));

        return () => { connection.stop(); };
    }, []);

    // Fetch analysis
    useEffect(() => {
        if (!selectedGame || !selectedGame.pgn || !rows || rows.length === 0) return;

        const fetchAnalysis = async () => {
            setIsAnalyzing(true);
            setAnalysisProgress(0);

            try {
                const openings = await openingBook();


                const movesDataPayload = [];
                rows.forEach(row => {
                    if (row.white) {
                        const whiteOpeningObj = findOpening(openings, row.white.fen);
                        movesDataPayload.push({
                            uci: row.white.uci,
                            fen: row.white.fen,
                            isCapture: row.white.isCapture,
                            isRecapture: row.white.isRecapture,
                            isForced: row.white.isForced,
                            opening: whiteOpeningObj ? whiteOpeningObj.name : null
                        });
                    }
                    if (row.black) {
                        const blackOpeningObj = findOpening(openings, row.black.fen);
                        movesDataPayload.push({
                            uci: row.black.uci,
                            fen: row.black.fen,
                            isCapture: row.black.isCapture,
                            isRecapture: row.black.isRecapture,
                            isForced: row.black.isForced,
                            opening: blackOpeningObj ? blackOpeningObj.name : null
                        });
                    }
                });

                const newAnalysisId = crypto.randomUUID();
                activeAnalysisIdRef.current = newAnalysisId;

                const response = await fetch('https://localhost:7058/api/GameAnalysis/classify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        AnalysisId: newAnalysisId,
                        Moves: movesDataPayload,
                        WhiteElo: selectedGame.white.rating,
                        BlackElo: selectedGame.black.rating
                    })
                });

                if (!response.ok) {
                    const errorDetails = await response.text();
                    console.error("Backend errors: ", errorDetails);
                    throw new Error('Failed to fetch analysis results. Please try again later.');
                }

                const data = await response.json();
                setWhiteMatchAccuracy(data.whiteAccuracy);
                setBlackMatchAccuracy(data.blackAccuracy);
                setWhiteEstimatedRating(data.whiteEstimatedElo);
                setBlackEstimatedRating(data.blackEstimatedElo);
                /*
                const normalizedClassifications = data.moveEvaluations.map(item => ({
                    classification: item.classification || item.Classication,
                    opening: item.openingName || item.OpeningName,
                    moveAccuracy: item.moveAccuracy || item.MoveAccuracy,
                    evaluation: Math.max(-10, Math.min(10, (item.generalEvaluation || item.GeneralEvaluation) / 100)),
                    bestMove: item.bestMove || item.BestMove,
                }));
                */
                const normalizedClassifications = data.moveEvaluations.map(item => ({

                    bestMove: item.bestMove ?? item.BestMove,
                    classification: item.classification ?? item.Classification,

                    winrate: item.winrate ?? item.Winrate,

                    bestMoveWinrate: item.bestMoveWinrate ?? item.BestMoveWinrate,
                    winrateDifference: item.winrateDifference ?? item.WinrateDifference,

                    secondBestMoveWinrate: item.secondBestMoveWinrate ?? item.SecondBestMoveWinrate,
                    secondWinrateDifference: item.secondWinrateDifference ?? item.SecondWinrateDifference,
                    bestSecondWinrateDiffrence: item.bestSecondWinrateDiffrence ?? item.BestSecondWinrateDiffrence,

                    generalEvaluation: Math.max(-10, Math.min(10, (item.generalEvaluation || item.GeneralEvaluation) / 100)),
                    mateIn: item.mateIn ?? item.MateIn,
                    myEvaluation: item.myEvaluation ?? item.MyEvaluation,
                    bestEvaluation: item.bestEvaluation ?? item.BestEvaluation,

                    secondBestEvaluation: item.secondBestEvaluation ?? item.SecondBestEvaluation,
                    centipawnsDifference: item.centipawnsDifference ?? item.CentipawnsDifference,

                    secondCentipawnsDifference: item.secondCentipawnsDifference ?? item.SecondCentipawnsDifference,

                    moveAccuracy: item.moveAccuracy ?? item.MoveAccuracy
                }));

                setMoveClassifications(normalizedClassifications);
            } catch (error) {
                console.error('Error fetching analysis results: ', error);
            } finally {
                setIsAnalyzing(false);
            }
        };

        fetchAnalysis();
    }, [selectedGame?.pgn]);

    const chartData = moveClassifications.map((move, index) => ({
        moveNumber: Math.floor(index / 2) + 1,
        evaluation: move.generalEvaluation || 0,
    }));

    return {
        isAnalyzing,
        analysisProgress,
        currentlyAnalyzedMove,
        whiteMatchAccuracy,
        blackMatchAccuracy,
        whiteEstimatedRating,
        blackEstimatedRating,
        moveClassifications,
        chartData
    };
};