import { useLocation, Link, useParams } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { useEffect, useState, useMemo } from "react";
import { ArrowBigLeft, ArrowBigRight } from 'lucide-react';

import EvaluationBar from '../components/Match/EvaluationBar';
import LoadingMoves from '../components/Match/LoadingMoves'
import MoveRows from '../components/Match/MoveRows'
import MovesCounts from '../components/Match/MovesCounts'
import MoveIcon from '../components/Match/MoveIcon';
import MatchChart from '../components/Match/MatchChart';
import PlayerMetricCard from '../components/Match/PlayerMetricCard';
import PlayerCard from '../components/Match/PlayerCard';

import { parsePgnToRows } from '../utils/pgnParser';
import { countMoves } from '../utils/countMoves';
import { useMatchAnalysis } from '../hooks/useMatchAnalysis';
import { useChessGames } from '../hooks/useChessGames';
import { usePlayerProfiles } from '../hooks/usePlayerProfiles';

import '../index.css';

function MatchView() {
    const { username, uuid } = useParams();
    const { fetchGames, games } = useChessGames();
    const location = useLocation();

    const selectedGame = useMemo(() => {
        if (location.state?.selectedGame) return location.state.selectedGame;
        return games.find(g => g.uuid === uuid) || null;
    }, [location.state, games, uuid]);

    const isWhite = useMemo(() => {
        if (location.state?.isWhite !== undefined) return location.state.isWhite;
        if (selectedGame && username) {
            return selectedGame.white.username.toLowerCase() === username.toLowerCase();
        }
        return null;
    }, [location.state, selectedGame, username]);

    const openingName = location.state?.openingName || "Opening z linku (do uzupełnienia)";

    const rows = useMemo(() => selectedGame ? parsePgnToRows(selectedGame.pgn) : [], [selectedGame]);

    const matchTime = useMemo(() => {
        if (!selectedGame?.time_control) return "--:--";
        const seconds = parseInt(selectedGame.time_control.split("+")[0]);
        return `${Math.floor(seconds / 3600)}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    }, [selectedGame]);

    const allFens = useMemo(() => {
        const fens = ["rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"];
        rows.forEach(row => {
            fens.push(row.white.fen);
            if (row.black) fens.push(row.black.fen);
        });
        return fens;
    }, [rows]);

    const [currentFen, setCurrentFen] = useState("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    const [moveIndex, setMoveIndex] = useState(0);
    const [time, setTime] = useState({ mine: matchTime, oponent: matchTime });

    const { avatars, nicknames, elos, nationalities } = usePlayerProfiles(selectedGame, isWhite);

    const {
        isAnalyzing,
        analysisProgress,
        currentlyAnalyzedMove,
        whiteMatchAccuracy,
        blackMatchAccuracy,
        whiteEstimatedRating,
        blackEstimatedRating,
        moveClassifications,
        chartData
    } = useMatchAnalysis(selectedGame, rows);

    const { whiteMoves = {}, blackMoves = {} } = useMemo(() => {
        return countMoves(moveClassifications) || {};
    }, [moveClassifications]);

    useEffect(() => {
        if (!location.state?.selectedGame && username && games.length === 0) {
            fetchGames(username);
        }

    }, [username]);


    const handleSelectMove = (fen, timeUpdate, newMoveIndex) => {
        setCurrentFen(fen);
        setTime(prev => ({ ...prev, ...timeUpdate }));
        setMoveIndex(newMoveIndex);
    };

    const handleNextMove = () => {
        if (moveIndex < allFens.length - 1) {
            const nextIndex = moveIndex + 1;
            setMoveIndex(nextIndex);
            setCurrentFen(allFens[nextIndex]);

            const rowIndex = Math.floor((nextIndex - 1) / 2);
            const isWhiteMove = nextIndex % 2 !== 0;

            if (isWhiteMove && rows[rowIndex]?.white) {
                setTime(prev => ({ ...prev, [isWhite ? 'mine' : 'oponent']: rows[rowIndex].white.time }));
            } else if (!isWhiteMove && rows[rowIndex]?.black) {
                setTime(prev => ({ ...prev, [isWhite ? 'oponent' : 'mine']: rows[rowIndex].black.time }));
            }
        }
    }; 
    const handlePrevMove = () => {
        if (moveIndex > 0) {
            const prevIndex = moveIndex - 1;
            setMoveIndex(prevIndex);
            setCurrentFen(allFens[prevIndex]);

            if (prevIndex === 0) {
                setTime({ mine: matchTime, oponent: matchTime });
                return;
            }

            const rowIndex = Math.floor((prevIndex - 1) / 2);
            const isWhiteMove = prevIndex % 2 !== 0;

            if (isWhiteMove && rows[rowIndex]?.white) {
                setTime(prev => ({ ...prev, [isWhite ? 'mine' : 'oponent']: rows[rowIndex].white.time }));
            } else if (!isWhiteMove && rows[rowIndex]?.black) {
                setTime(prev => ({ ...prev, [isWhite ? 'oponent' : 'mine']: rows[rowIndex].black.time }));
            }
        }
    };

    const flatMoves = [];
    rows.forEach(row => {
        flatMoves.push(row.white);
        if (row.black) flatMoves.push(row.black);
    });
    const currentMove = moveIndex > 0 ? flatMoves[moveIndex - 1] : null;

    const renderClassificationOverlay = () => {
        if (!currentMove || !currentMove.to || !currentClassification) return null;

        const fileChar = currentMove.to.charCodeAt(0);
        const rankChar = currentMove.to[1];

        let fileIndex = fileChar - 97;
        let rankIndex = 8 - parseInt(rankChar);

        if (!isWhite) {
            fileIndex = 7 - fileIndex;
            rankIndex = 7 - rankIndex;
        }

        const leftPercent = fileIndex * 12.5;
        const topPercent = rankIndex * 12.5;

        return (
            <div
                style={{
                    position: 'absolute',
                    left: `${leftPercent}%`,
                    top: `${topPercent}%`,
                    width: '12.5%',
                    height: '12.5%',
                    pointerEvents: 'none',
                    zIndex: 100
                }}
            >
                <MoveIcon
                    classification={currentClassification}
                    style={{
                        position: 'absolute',
                        top: '-6px',
                        right: '-6px',
                        width: '38%',
                        height: '38%',
                        filter: 'drop-shadow(0px 2px 4px rgba(0,0,0,0.5))'
                    }}
                />
            </div>
        );
    };

    const currentClassification = moveIndex > 0 ? moveClassifications[moveIndex - 1]?.classification : null;
    let currentEvaluation = (moveIndex > 0 && moveClassifications[moveIndex - 1]) ? moveClassifications[moveIndex - 1].generalEvaluation : 0;
    const currentMateIn = moveIndex > 0 ? (moveClassifications[moveIndex - 1]?.mateIn || null) : null;
    const currentBestMove = (moveIndex > 0 && moveClassifications[moveIndex - 1]?.classification !== "Best") ? moveClassifications[moveIndex - 1]?.bestMove : null;
    const currentGradient = isWhite ? (currentEvaluation > 0 ? currentEvaluation/10 : 0.0) : ( currentEvaluation < 0 ? -currentEvaluation/10 : 0.0)
    let bestArrow = [];

    if (currentBestMove && currentBestMove.length >= 4) {
        bestArrow = [{
            startSquare: currentBestMove.substring(0, 2),
            endSquare: currentBestMove.substring(2, 4),
            color: 'rgba(180, 41, 249, 0.7)'
        }];
    }

    return (
        <div className="min-h-screen w-full bg-[#191a24] text-white flex flex-col">
            <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[0.6fr_2.6fr_1.1fr] gap-2 mx-auto w-full items-stretch">

                {/* Left Column*/}
                <div className="bg-[#2b2d42] h-full w-full p-6 flex flex-col gap-6">
                   
                    

                    
                    <div className="min-h-[150px] w-full">
                        {!isAnalyzing && chartData?.length > 0 ? (
                            <PlayerMetricCard
                                color={"White"}
                                accuracy={whiteMatchAccuracy}
                                estimatedElo={whiteEstimatedRating}
                            />
                        ) : (
                            <div className="w-full h-[150px] bg-[#191a24]/70 border border-[#b429f9]/20 animate-pulse rounded-lg" />
                        )}
                    </div>
                    <div className="min-h-[150px] w-full">
                        {!isAnalyzing && chartData?.length > 0 ? (
                            <PlayerMetricCard
                                color={"Black"}
                                accuracy={blackMatchAccuracy}
                                estimatedElo={blackEstimatedRating}
                            />
                        ) : (
                            <div className="w-full h-[150px] bg-[#191a24]/70 border border-[#b429f9]/20 animate-pulse rounded-lg" />
                        )}
                    </div>

                    <div className="min-h-[300px] w-full">
                        {!isAnalyzing && chartData?.length > 0 ? (
                            <MatchChart chartData={chartData} />
                        ) : (
                            <div className="w-full h-[300px] bg-[#191a24]/70 border border-[#b429f9]/20 animate-pulse rounded-lg" />
                        )}
                    </div>
                    <div className="min-h-[300px] w-full">
                        {!isAnalyzing ? (
                            <div className="flex flex-cols border border-[#b429f9] rounded-lg bg-[#191a24]">
                                <MovesCounts moveNumbers={whiteMoves} color="White" isWhite={isWhite} />
                                <MovesCounts moveNumbers={blackMoves} color="Black" isWhite={isWhite} />
                            </div>
                        ) : (
                            <div className="w-full h-[300px] bg-[#191a24]/70 border border-[#b429f9]/20 animate-pulse rounded-lg" />
                        )}
                    </div>

                </div>

                {/* Middle Column */}
                <div className="relative bg-[#2b2d42] w-full rounded-lg max-w-[1100px] min-h-[860px] mx-auto my-auto flex flex-col overflow-hidden">

                    {/* Gradient */}
                    <div
                        className="absolute inset-0 pointer-events-none transition-opacity duration-700 ease-in-out"
                        style={{
                            backgroundImage: `linear-gradient(to bottom, transparent, rgba(180, 41, 249, 1))`,
                            opacity: currentGradient
                        }}
                    />

                    <div className="relative z-10 flex flex-col h-full w-full">
                        {/*Opponent */}
                        <PlayerCard
                            avatar={avatars.oponent}
                            nickname={nicknames.oponent}
                            nationality={nationalities.oponent}
                            elo={elos.oponent}
                            time={time.oponent}
                        />

                        {/*Board*/}
                        <div className="flex-1 flex items-center justify-center">
                            <div className="flex flex-row gap-4 h-[825px]">
                                {!isAnalyzing && moveClassifications?.length > 0 && (
                                    <div className="h-full py-1">
                                        <EvaluationBar evaluation={currentEvaluation} isWhiteBottom={isWhite} mateIn={currentMateIn} />
                                    </div>
                                )}

                                <div className="w-[825px] h-[825px] relative shadow-2xl">
                                    <Chessboard
                                        options={{
                                            position: currentFen,
                                            boardOrientation: isWhite ? 'white' : 'black',
                                            animationDuration: 900,
                                            arrows: bestArrow
                                        }}
                                    />
                                    {renderClassificationOverlay()}
                                </div>
                            </div>
                        </div>

                        {/* Player */}
                        <PlayerCard
                            avatar={avatars.mine}
                            nickname={nicknames.mine}
                            nationality={nationalities.mine}
                            elo={elos.mine}
                            time={time.mine}
                        />
                    </div>
                </div>

                {/* Right Column */}
                <div className="bg-[#2b2d42] min-h-full w-full p-4 flex flex-col gap-4 lg:max-h-[860px] lg:h-full lg:my-auto">
                    <div className="shrink-0 bg-[#2b2d42] h-[40px] w-full rounded-lg flex flex-col items-center justify-center">
                        <p className="text-sm text-gray-400 font-semibold">{openingName}</p>
                    </div>

                    <div className="flex-1 min-h-0 bg-[#2b2d42] w-full rounded p-4 border border-[#b429f9] flex flex-col relative overflow-hidden">
                        {isAnalyzing ? (

                            <LoadingMoves currentlyAnalyzedMove={currentlyAnalyzedMove} analysisProgress={analysisProgress} />

                        ) : (
                            
                            <MoveRows
                                isWhite={isWhite}
                                moveIndex={moveIndex}
                                rows={rows}
                                moveClassifications={moveClassifications}
                                onSelectMove={handleSelectMove}
                                />
                        )}
                    </div>

                    {/* Controls */}
                    <div className="shrink-0 flex gap-4 mt-2">
                        <button
                            className="flex-1 h-14 bg-[#454655] border border-[#9c43f8] rounded-lg flex items-center justify-center hover:opacity-80 hover:border-white transition-colors duration-400 disabled:opacity-30 disabled:hover:border-[#9c43f8]"
                            onClick={handlePrevMove}
                            disabled={isAnalyzing}
                        >
                            <ArrowBigLeft className="w-8 h-8 text-[#b429f9]" />
                        </button>
                        <button
                            className="flex-1 h-14 bg-[#454655] border border-[#9c43f8] rounded-lg flex items-center justify-center hover:opacity-80 hover:border-white transition-colors duration-400 disabled:opacity-30 disabled:hover:border-[#9c43f8]"
                            onClick={handleNextMove}
                            disabled={isAnalyzing}
                        >
                            <ArrowBigRight className="w-8 h-8 text-[#b429f9]" />
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
}

export default MatchView;