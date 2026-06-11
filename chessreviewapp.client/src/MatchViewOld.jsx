import { useLocation, Link } from 'react-router-dom';

import { Chessboard } from 'react-chessboard';

import { useEffect, useState, useRef, useMemo } from "react";

import { ArrowBigLeft, ArrowBigRight, Loader2 } from 'lucide-react';

import MoveIcon from './components/Match/MoveIcon';

import { parsePgnToRows } from './utils/pgnParser';

import EvaluationBar from './components/Match/EvaluationBar';

import { HubConnectionBuilder } from '@microsoft/signalr';

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

import './index.css';

// --- KOMPONENT PASKA EWALUACJI ---

// --- KOMPONENT PASKA EWALUACJI ---

// --- KOMPONENT IKON SVG ---






function MatchView() {

    const location = useLocation();

    const selectedGame = location.state?.selectedGame;

    const isWhite = location.state?.isWhite;

    const openingName = location.state?.openingName || "Unknown Opening";



    const [isAnalyzing, setIsAnalyzing] = useState(true);

    const [analysisProgress, setAnalysisProgress] = useState(0);

    const activeAnalysisIdRef = useRef(null);

    const [currentlyAnalyzedMove, setCurrentlyAnalyzedMove] = useState('');

    const [gradientOpacity] = useState(0.1);

    const defaultAvatar = "https://www.chess.com/bundles/web/images/user-image.svg";

    const [avatars, setAvatars] = useState({ mine: defaultAvatar, oponent: defaultAvatar });

    const [nicknames, setNicknames] = useState({ mine: "You", oponent: "Opponent" });

    const [elos, setElos] = useState({ mine: "?", oponent: "?" });

    const [nationalities, setNationalities] = useState({ mine: "?", oponent: "?" });

    const [currentFen, setCurrentFen] = useState("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");

    const [moveIndex, setMoveIndex] = useState(0);

    const [whiteMatchAccuracy, setWhiteMatchAccuracy] = useState(0);

    const [blackMatchAccuracy, setBlackMatchAccuracy] = useState(0);

    const [whiteEstimatedRating, setWhiteEstimatedRating] = useState(null);

    const [blackEstimatedRating, setBlackEstimatedRating] = useState(null);



    const seconds = selectedGame?.time_control

        ? parseInt(selectedGame.time_control.split('+')[0])

        : 0;



    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor((seconds % 3600) / 60);

    const secs = seconds % 60;

    const matchTime = `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;



    const [time, setTime] = useState({

        mine: matchTime ? matchTime.toString() : "--:--",

        oponent: matchTime ? matchTime.toString() : "--:--"

    });

    const [moveClassifications, setMoveClassifications] = useState([]);



    // HOOKI EFEKTÓW SĄ ZARAZ POD STANEM



    useEffect(() => {

        const connection = new HubConnectionBuilder()

            .withUrl("https://localhost:7058/chesshub")

            .withAutomaticReconnect()

            .build();



        connection.start()

            .then(() => {

                // ZMIANA: Odbieramy incomingAnalysisId jako pierwszy parametr

                connection.on("AnalysisProgress", (incomingAnalysisId, percent, moveString) => {

                    // Filtrowanie: Aktualizuj pasek TYLKO, jeśli to nasza obecna analiza

                    if (incomingAnalysisId === activeAnalysisIdRef.current) {

                        setAnalysisProgress(percent);

                        setCurrentlyAnalyzedMove(moveString);

                    }

                });

            })

            .catch(err => console.error("SignalR Connection Error: ", err));



        return () => {

            connection.stop();

        };

    }, []);



    // 2. Hook do pobierania analizy (zależny od selectedGame)

    const rows = useMemo(() => selectedGame ? parsePgnToRows(selectedGame.pgn) : [], [selectedGame]);
    useEffect(() => {

        if (!selectedGame || !selectedGame.pgn) return;


        if (!rows || rows.length === 0) return;



        const movesDataPayload = [];



        rows.forEach(r => {

            if (r.white) {

                movesDataPayload.push({

                    uci: r.white.uci,

                    isCapture: r.white.isCapture,

                    isForced: r.white.isForced

                });

            }

            if (r.black) {

                movesDataPayload.push({

                    uci: r.black.uci,

                    isCapture: r.black.isCapture,

                    isForced: r.black.isForced

                });

            }

        });

        const newAnalysisId = crypto.randomUUID();



        activeAnalysisIdRef.current = newAnalysisId;



        const fetchAnalysis = async () => {

            setIsAnalyzing(true);

            setAnalysisProgress(0);

            try {

                const response = await fetch('https://localhost:7058/api/GameAnalysis/classify', {

                    method: 'POST',

                    headers: { 'Content-Type': 'application/json' },

                    // JSON z wielkimi literami tak jak w DTO

                    body: JSON.stringify({

                        AnalysisId: newAnalysisId,

                        Moves: movesDataPayload,

                        WhiteElo: selectedGame.white.rating,

                        BlackElo: selectedGame.black.rating

                    })

                });

                if (!response.ok) {

                    const errorDetails = await response.text();

                    console.error("Szczegóły błędu 400 z backendu:", errorDetails);

                    throw new Error(`Błąd HTTP! Status: ${response.status}`);

                }

                const data = await response.json();



                setWhiteMatchAccuracy(data.whiteAccuracy);

                setBlackMatchAccuracy(data.blackAccuracy);

                setWhiteEstimatedRating(data.whiteEstimatedElo);

                setBlackEstimatedRating(data.blackEstimatedElo);



                const normalizedClassifications = data.moveEvaluations.map(item => ({

                    clasification: item.classification || item.Classification,

                    moveAccuracy: item.moveAccuracy,

                    evaluation: Math.max(-10, Math.min(10, (item.generalEvaluation || item.GeneralEvaluation) / 100)),

                    bestMove: item.bestMove || item.BestMove

                }));

                setMoveClassifications(normalizedClassifications);

            } catch (error) {

                console.error("Błąd podczas połączenia z API:", error);

            } finally {

                setIsAnalyzing(false);

            }

        };

        fetchAnalysis();

    }, [selectedGame?.pgn]);



    // 3. Hook do pobierania awatarów (zależny od username'ów)

    useEffect(() => {

        // Ponownie, sprawdzamy wewnątrz.

        if (!selectedGame) return;



        const fetchAvatars = async () => {

            try {

                const whiteResponse = await fetch(`https://api.chess.com/pub/player/${selectedGame.white.username}`);

                const blackResponse = await fetch(`https://api.chess.com/pub/player/${selectedGame.black.username}`);



                const whiteData = await whiteResponse.json();

                const blackData = await blackResponse.json();



                if (isWhite) {

                    setAvatars({ mine: whiteData.avatar || defaultAvatar, oponent: blackData.avatar || defaultAvatar });

                    setNicknames({ mine: whiteData.username || "You", oponent: blackData.username || "Opponent" });

                    setElos({ mine: selectedGame.white.rating || "?", oponent: selectedGame.black.rating || "?" });

                    setNationalities({ mine: whiteData.country ? whiteData.country.split('/').pop().toUpperCase() : "?", oponent: blackData.country ? blackData.country.split('/').pop().toUpperCase() : "?" });

                } else {

                    setAvatars({ mine: blackData.avatar || defaultAvatar, oponent: whiteData.avatar || defaultAvatar });

                    setNicknames({ mine: blackData.username || "You", oponent: whiteData.username || "Opponent" });

                    setElos({ mine: selectedGame.black.rating || "?", oponent: selectedGame.white.rating || "?" });

                    setNationalities({ mine: blackData.country ? blackData.country.split('/').pop().toUpperCase() : "?", oponent: whiteData.country ? whiteData.country.split('/').pop().toUpperCase() : "?" });

                }

            } catch (error) {

                console.error("Error fetching avatars:", error);

            }

        };



        fetchAvatars();

    }, [selectedGame?.white?.username, selectedGame?.black?.username, isWhite]);





    if (!selectedGame) {

        return (

            <div className="min-h-screen bg-[#191a24] text-white p-8 flex items-center justify-center">

                <div className="text-center">

                    <h1 className="text-2xl text-[#b429f9] mb-4">No game selected</h1>

                    <p className="text-gray-400 mb-6">Please go back and select a game to view the match details.</p>

                    <Link to="/" className="text-[#b429f9] hover:underline">Go Back</Link>

                </div>

            </div>

        );

    }




    const allFens = ["rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"];

    rows.forEach(row => {

        allFens.push(row.white.fen);

        if (row.black) allFens.push(row.black.fen);

    });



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

    const currentClassification = moveIndex > 0 ? moveClassifications[moveIndex - 1]?.clasification : null;

    const currentEvaluation = (moveIndex > 0 && moveClassifications[moveIndex - 1])

        ? moveClassifications[moveIndex - 1].evaluation

        : 0;

    const chartData = moveClassifications.map((move, index) => ({

        moveNumber: Math.floor(index / 2) + 1,

        evaluation: move.evaluation || 0,

    }));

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

    const currentBestMove = (moveIndex > 0 && moveClassifications[moveIndex - 1] && moveClassifications[moveIndex - 1].clasification != "Best")

        ? moveClassifications[moveIndex - 1].bestMove

        : null;



    let bestArrow = [];

    if (currentBestMove && currentBestMove.length >= 4) {

        // Format UCI, np. "e2e4"

        const fromSquare = currentBestMove.substring(0, 2);

        const toSquare = currentBestMove.substring(2, 4);



        bestArrow = [

            {

                startSquare: fromSquare,

                endSquare: toSquare,

                color: 'rgba(180, 41, 249, 0.7)'

            }

        ];

    }



    return (

        <div className="min-h-screen w-full bg-[#191a24] text-white flex flex-col">

            <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[0.6fr_2.6fr_1.1fr] gap-2 mx-auto w-full items-stretch">

                {/* Left Column */}

                <div className="bg-[#2b2d42] h-full w-full p-6 flex flex-col gap-6">

                    {/* Sekcja dokładności */}

                    

                    <div className="grid grid-cols-1 gap-4">

                        <div className="flex flex-col items-center gap-2 border border-[#b429f9] rounded-lg p-4 bg-[#191a24]">

                            <span className="text-gray-400 text-sm">Black Accuracy</span>

                            <span className="text-[#b429f9] font-mono text-2xl font-bold">{blackMatchAccuracy}%</span>

                        </div>

                    </div>

                    <div className="grid grid-cols-1 gap-4">

                        <div className="flex flex-col items-center gap-2 border border-[#b429f9] rounded-lg p-4 bg-[#191a24]">

                            <span className="text-gray-400 text-sm">White Estimated Elo</span>

                            <span className="text-[#b429f9] font-mono text-2xl font-bold">{whiteEstimatedRating}</span>

                        </div>



                    </div>

                    <div className="grid grid-cols-1 gap-4">

                        <div className="flex flex-col items-center gap-2 border border-[#b429f9] rounded-lg p-4 bg-[#191a24]">

                            <span className="text-gray-400 text-sm">Black Estimated Elo</span>

                            <span className="text-[#b429f9] font-mono text-2xl font-bold">{blackEstimatedRating}</span>

                        </div>

                    </div>





                    {/* Wykres Ewaluacji */}

                    {(!isAnalyzing && chartData.length > 0 &&

                        <div className="flex-1 min-h-[300px] max-h-[300px] border border-[#b429f9] rounded-lg p-4 bg-[#191a24] flex flex-col">

                            <h3 className="text-gray-400 text-sm mb-4 text-center">Game Evaluation</h3>

                            <div className="flex-1 w-full">

                                <ResponsiveContainer width="100%" height="100%">

                                    <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>

                                        <defs>

                                            <linearGradient id="colorEval" x1="0" y1="0" x2="0" y2="1">

                                                <stop offset="5%" stopColor="#ffffff" stopOpacity={0.8} />

                                                <stop offset="50%" stopColor="#b429f9" stopOpacity={0.2} />

                                                <stop offset="95%" stopColor="#000000" stopOpacity={0.8} />

                                            </linearGradient>

                                        </defs>

                                        <XAxis dataKey="moveNumber" hide />

                                        <YAxis domain={[-10, 10]} stroke="#454655" />

                                        <Tooltip

                                            contentStyle={{ backgroundColor: '#2b2d42', borderColor: '#b429f9' }}

                                            labelFormatter={(label) => `Move: ${label}`}

                                        />

                                        <ReferenceLine y={0} stroke="#454655" strokeDasharray="3 3" />

                                        <Area

                                            type="step"

                                            dataKey="evaluation"

                                            stroke="#b429f9"

                                            fillOpacity={1}

                                            fill="url(#colorEval)"

                                        />

                                    </AreaChart>

                                </ResponsiveContainer>

                            </div>

                        </div>

                    )}

                </div>



                {/* Middle Column */}

                <div className="bg-gradient-to-b from-[#2b2d42] to-[#b429f9] w-full rounded-lg max-w-[1100px] min-h-[860px] mx-auto my-auto flex flex-col" style={{ backgroundImage: `linear-gradient(to bottom, #2b2d42, rgba(180, 41, 249, ${gradientOpacity}))` }}>

                    <div className="h-[75px] bg-[#454655] shrink-0 rounded-lg flex flex-row">

                        <div className="shrink-0 pl-4 flex flex-col items-center justify-center">

                            <img src={avatars.oponent} alt="Oponent Avatar" className="h-3/4 rounded border-2 border-[#b429f9]" />

                        </div>

                        <div className="shrink-0 p-4 flex items-center flex-col justify-center text-lg font-semibold">

                            <div className="flex items-center">

                                <p>{nicknames.oponent}</p>

                                <p className="ml-2 font-normal text-base">{nationalities.oponent}</p>

                            </div>

                            <div className="shrink-0 border border-[#b429f9] rounded w-1/2 center text-center mt-1 text-sm font-normal mr-auto">

                                {elos.oponent}

                            </div>

                        </div>

                        <div className="shrink-0 ml-auto mr-5 flex items-center justify-center">

                            <div className="border border-[#b429f9] rounded flex items-center justify-center p-2 w-auto min-w-[80px] mr-2">

                                <p className="text-lg">{time.oponent}</p>

                            </div>

                        </div>

                    </div>



                    <div className="flex-1 flex items-center justify-center">

                        {/* Kontener trzymający pasek i szachownicę obok siebie */}

                        <div className="flex flex-row gap-4 h-[825px]">

                            {/* Pionowy pasek ewaluacji */}

                            {!isAnalyzing && moveClassifications.length > 0 && (

                                <div className="h-full py-1">

                                    <EvaluationBar

                                        evaluation={currentEvaluation}

                                        isWhiteBottom={isWhite}

                                    />

                                </div>

                            )}



                            {/* Szachownica */}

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



                    <div className="h-[75px] bg-[#454655] shrink-0 rounded-lg flex flex-row">

                        <div className="shrink-0 pl-4 flex flex-col items- justify-center">

                            <img src={avatars.mine} alt="Mine Avatar" className="h-3/4 rounded border-2 border-[#b429f9]" />

                        </div>

                        <div className="shrink-0 p-4 flex items-center flex-col justify-center text-lg font-semibold">

                            <div className="flex items-center">

                                <p>{nicknames.mine}</p>

                                <p className="ml-2 font-normal text-base">{nationalities.mine}</p>

                            </div>

                            <div className="shrink-0 border border-[#b429f9] rounded-md w-1/2 text-center mt-1 text-sm font-normal mr-auto">

                                {elos.mine}

                            </div>

                        </div>

                        <div className="shrink-0 ml-auto mr-5 flex items-center justify-center">

                            <div className="border border-[#b429f9] rounded flex items-center justify-center p-2 w-auto min-w-[80px] mr-2">

                                <p className="text-lg">{time.mine}</p>

                            </div>

                        </div>

                    </div>

                </div>



                {/* Right Column */}

                <div className="bg-[#2b2d42] min-h-full w-full p-4 flex flex-col gap-4 lg:max-h-[860px] lg:h-full lg:my-auto">

                    <div className="shrink-0 bg-[#2b2d42] h-[40px] w-full rounded-lg flex flex-col items-center justify-center">

                        <p className="text-sm text-gray-400 font-semibold">{openingName}</p>

                    </div>



                    <div className="flex-1 min-h-0 bg-[#2b2d42] w-full rounded p-4 border border-[#b429f9] flex flex-col relative overflow-hidden">



                        {isAnalyzing ? (

                            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#2b2d42] px-6">

                                <Loader2 className="w-12 h-12 text-[#b429f9] animate-spin mb-4" />

                                <h2 className="text-xl font-bold mb-2">Analyzing Match...</h2>

                                <p className="text-gray-400 mb-6 text-center text-sm">

                                    Engine is working on move: <span className="text-[#b429f9] font-mono">{currentlyAnalyzedMove || '...'}</span>

                                </p>



                                <div className="w-full bg-[#191a24] rounded-full h-4 mb-2 overflow-hidden border border-[#b429f9]/30">

                                    <div

                                        className="bg-gradient-to-r from-[#b429f9] to-[#d685ff] h-4 rounded-full transition-all duration-300 ease-out"

                                        style={{ width: `${analysisProgress}%` }}

                                    ></div>

                                </div>

                                <span className="text-sm text-gray-400 font-mono">{analysisProgress}%</span>

                            </div>

                        ) : (

                            <div className="h-full overflow-y-auto w-full pr-2 scrollbar-thin scrollbar-thumb-[#b429f9]/50 scrollbar-track-transparent">

                                {rows.map((row, index) => {

                                    const whiteItem = moveClassifications[index * 2];

                                    const blackItem = moveClassifications[index * 2 + 1];



                                    const whiteClass = whiteItem?.clasification || whiteItem?.Classification;

                                    const blackClass = blackItem?.clasification || blackItem?.Classification;



                                    return (

                                        <div key={index} className="grid grid-cols-[0.5fr_1fr_1fr] gap-2 px-2 py-3 cursor-pointer even:bg-[#252739] odd:bg-[#2b2d42] border-b border-[#191a24]">

                                            <div className="text-gray-500 font-mono flex items-center justify-center">

                                                {row.moveNumber}.

                                            </div>

                                            <div className={`flex flex-col hover:bg-[#3b3d52] p-1 rounded transition-colors ${moveIndex === (index * 2) + 1 ? 'bg-[#b429f9]/30 border border-[#b429f9]' : 'border border-transparent'}`}

                                                onClick={() => {

                                                    setCurrentFen(row.white.fen);

                                                    setTime(prev => ({ ...prev, [isWhite ? 'mine' : 'oponent']: row.white.time }));

                                                    setMoveIndex((index * 2) + 1);

                                                }}>

                                                <div className="flex items-center">

                                                    <span className="font-bold text-white">{row.white.san}</span>

                                                    <MoveIcon classification={whiteClass} className="inline ml-1 w-4 h-4" />

                                                </div>

                                                <span className="text-xs text-gray-400 font-mono">{row.white.time}</span>

                                            </div>

                                            <div className={`flex flex-col hover:bg-[#3b3d52] p-1 rounded transition-colors ${moveIndex === (index * 2) + 2 ? 'bg-[#b429f9]/30 border border-[#b429f9]' : 'border border-transparent'}`}

                                                onClick={() => {

                                                    if (row.black) {

                                                        setCurrentFen(row.black.fen);

                                                        setTime(prev => ({ ...prev, [isWhite ? 'oponent' : 'mine']: row.black.time }));

                                                        setMoveIndex((index * 2) + 2);

                                                    }

                                                }}>

                                                {row.black && (

                                                    <>

                                                        <div className="flex items-center">

                                                            <span className="font-bold text-gray-300">{row.black.san}</span>

                                                            <MoveIcon classification={blackClass} className="inline ml-1 w-4 h-4" />

                                                        </div>

                                                        <span className="text-xs text-gray-500 font-mono">{row.black.time}</span>

                                                    </>

                                                )}

                                            </div>

                                        </div>

                                    );

                                })}

                            </div>

                        )}

                    </div>



                    <div className="shrink-0 flex gap-4 mt-2">

                        <button className="flex-1 h-14 bg-[#454655] border border-[#9c43f8] rounded-lg flex items-center justify-center hover:opacity-80 hover:border-white transition-colors duration-400 disabled:opacity-30 disabled:hover:border-[#9c43f8]"

                            onClick={handlePrevMove}

                            disabled={isAnalyzing}>

                            <ArrowBigLeft className="w-8 h-8 text-[#b429f9]" />

                        </button>

                        <button className="flex-1 h-14 bg-[#454655] border border-[#9c43f8] rounded-lg flex items-center justify-center hover:opacity-80 hover:border-white transition-colors duration-400 disabled:opacity-30 disabled:hover:border-[#9c43f8]"

                            onClick={handleNextMove}

                            disabled={isAnalyzing}>

                            <ArrowBigRight className="w-8 h-8 text-[#b429f9]" />

                        </button>

                    </div>

                </div>

            </div>

        </div>

    );

}



export default MatchView;

