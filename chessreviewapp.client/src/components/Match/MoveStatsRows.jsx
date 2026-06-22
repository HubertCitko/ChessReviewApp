import MoveIcon from './MoveIcon';

const MoveRows = ({ isWhite, moveIndex, rows, moveClassifications, onSelectMove }) => {
    const gridLayout = "grid grid-cols-[1.5fr_repeat(13,1fr)] gap-2 px-2 items-center text-center hover:bg-black/50 rounded-xl";
    const cellStyle = "text py-1 border border-[#3b3d52] ext-gray-200"; 

    return (
        <div className="h-full overflow-y-auto w-full pr-2 scrollbar-thin scrollbar-thumb-[#b429f9]/50 scrollbar-track-transparent">
            {rows.map((row, index) => {
                const whiteItem = moveClassifications[index * 2];
                const blackItem = moveClassifications[index * 2 + 1];

                const whiteClass = whiteItem?.classification || whiteItem?.Classification;
                const blackClass = blackItem?.classification || blackItem?.Classification;

                return (
                    <div key={index} className="flex flex-col gap-3 px-2 py-4 even:bg-[#252739] odd:bg-[#2b2d42] border-b border-[#191a24]">

                        <div className={`${gridLayout} text-gray-300 text-[12px] tracking-wide uppercase font-medium mb-1`}>
                            <div className="text-left pl-4 text-gray-200 text-sm">{row.moveNumber}.</div>
                            <div className="border-b border-[#3b3d52] pb-1">Best Move</div>
                            <div className="border-b border-[#3b3d52] pb-1">Winrate</div>
                            <div className="border-b border-[#3b3d52] pb-1">Best Winrate</div>
                            <div className="border-b border-[#3b3d52] pb-1">Best-Mine</div>
                            <div className="border-b border-[#3b3d52] pb-1">SecBest Winrate</div>
                            <div className="border-b border-[#3b3d52] pb-1">SecBest-Mine</div>
                            <div className="border-b border-[#3b3d52] pb-1">Best-SecBest</div>
                            <div className="border-b border-[#3b3d52] pb-1">My CP</div>
                            <div className="border-b border-[#3b3d52] pb-1">Best CP</div>
                            <div className="border-b border-[#3b3d52] pb-1">SecBest CP</div>
                            <div className="border-b border-[#3b3d52] pb-1">BestCP-MineCP</div>
                            <div className="border-b border-[#3b3d52] pb-1">SecBestCP-MineCP</div>
                            <div className="border-b border-[#3b3d52] pb-1">Accuracy</div>
                        </div>

                        <div className={gridLayout}>
                            <div className={`flex flex-col justify-center py-1.5 px-2 hover:bg-[#3b3d52] rounded cursor-pointer transition-colors ${moveIndex === (index * 2) + 1 ? 'bg-[#b429f9]/30 border border-[#b429f9]' : 'border border-transparent'}`}
                                onClick={() => {
                                    onSelectMove(
                                        row.white.fen,
                                        { [isWhite ? 'mine' : 'oponent']: row.white.time },
                                        (index * 2) + 1
                                    )
                                }}>
                                <div className="flex items-center justify-center">
                                    <span className="font-bold text-white">{row.white.san}</span>
                                    <MoveIcon classification={whiteClass} className="inline ml-1 w-6 h-6" />
                                </div>
                                <span className="text-[10px] text-gray-400 font-mono mt-0.5">{row.white.time}</span>
                            </div>

                            {/* Dane Białych */}
                            <div className={cellStyle}>{whiteItem?.bestMove }</div>
                            <div className={cellStyle}>{whiteItem?.winrate }</div>
                            <div className={cellStyle}>{whiteItem?.bestMoveWinrate }</div>
                            <div className={cellStyle}>{whiteItem?.winrateDifference }</div>
                            <div className={cellStyle}>{whiteItem?.secondBestMoveWinrate}</div>
                            <div className={cellStyle}>{whiteItem?.secondWinrateDifference }</div>
                            <div className={cellStyle}>{whiteItem?.bestSecondWinrateDiffrence }</div>
                            <div className={cellStyle}>{whiteItem?.myEvaluation }</div>
                            <div className={cellStyle}>{whiteItem?.bestEvaluation}</div>
                            <div className={cellStyle}>{whiteItem?.secondBestEvaluation}</div>
                            <div className={cellStyle}>{whiteItem?.centipawnsDifference }</div>
                            <div className={cellStyle}>{whiteItem?.secondCentipawnsDifference }</div>
                            <div className={cellStyle}>{whiteItem?.moveAccuracy }</div>
                        </div>

                        {row.black && (
                            <div className={gridLayout}>
                                <div className={`flex flex-col justify-center py-1.5 px-2 hover:bg-[#3b3d52] rounded cursor-pointer transition-colors ${moveIndex === (index * 2) + 2 ? 'bg-[#b429f9]/30 border border-[#b429f9]' : 'border border-transparent'}`}
                                    onClick={() => {
                                        onSelectMove(
                                            row.black.fen,
                                            { [isWhite ? 'oponent' : 'mine']: row.black.time },
                                            (index * 2) + 2
                                        );
                                    }}>
                                    <div className="flex items-center justify-center">
                                        <span className="font-bold text-gray-300">{row.black.san}</span>
                                        <MoveIcon classification={blackClass} className="inline ml-1 w-6 h-6" />
                                    </div>
                                    <span className="text-[10px] text-gray-500 font-mono mt-0.5">{row.black.time}</span>
                                </div>

                                {/* Dane Czarnych */}
                                <div className={cellStyle}>{blackItem?.bestMove }</div>
                                <div className={cellStyle}>{blackItem?.winrate }</div>
                                <div className={cellStyle}>{blackItem?.bestMoveWinrate }</div>
                                <div className={cellStyle}>{blackItem?.winrateDifference }</div>
                                <div className={cellStyle}>{blackItem?.secondBestMoveWinrate }</div>
                                <div className={cellStyle}>{blackItem?.secondWinrateDifference}</div>
                                <div className={cellStyle}>{blackItem?.bestSecondWinrateDiffrence}</div>
                                <div className={cellStyle}>{blackItem?.myEvaluation }</div>
                                <div className={cellStyle}>{blackItem?.bestEvaluation }</div>
                                <div className={cellStyle}>{blackItem?.secondBestEvaluation }</div>
                                <div className={cellStyle}>{blackItem?.centipawnsDifference }</div>
                                <div className={cellStyle}>{blackItem?.secondCentipawnsDifference }</div>
                                <div className={cellStyle}>{blackItem?.moveAccuracy }</div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

export default MoveRows;