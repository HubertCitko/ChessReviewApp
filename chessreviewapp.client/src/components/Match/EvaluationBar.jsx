const EvaluationBar = ({ evaluation, mateIn, isWhiteBottom = true }) => {
    const clampedEval = Math.max(-10, Math.min(10, evaluation));
    const whitePercentage = 50 + (clampedEval * 5);
    const blackPercentage = 100 - whitePercentage;

    const topHeight = isWhiteBottom ? blackPercentage : whitePercentage;
    const bottomHeight = isWhiteBottom ? whitePercentage : blackPercentage;
    const topColorClass = isWhiteBottom ? "bg-[#302e2b] text-gray-300" : "bg-[#ffffff] text-black";
    const bottomColorClass = isWhiteBottom ? "bg-[#ffffff] text-black" : "bg-[#302e2b] text-gray-300";

    const absEval = Math.abs(evaluation).toFixed(1);
    const evalText = mateIn > 0 ? `M${mateIn}` : evaluation > 0 ? `+${absEval}` : (evaluation < 0 ? `-${absEval}` : '0.0');

    const whiteIsWinning = evaluation >= 0;
    const showTextOnBottom = isWhiteBottom ? whiteIsWinning : !whiteIsWinning;

    return (
        <div className="w-8 h-full rounded flex flex-col overflow-hidden border border-[#b429f9]/30 relative font-mono text-xs font-bold bg-[#302e2b]">
            <div
                className={`w-full transition-all duration-700 ease-in-out flex items-start justify-center pt-2 ${topColorClass}`}
                style={{ height: `${topHeight}%` }}
            >
                {!showTextOnBottom && <span>{evalText}</span>}
            </div>
            <div
                className={`w-full transition-all duration-700 ease-in-out flex items-end justify-center pb-2 ${bottomColorClass}`}
                style={{ height: `${bottomHeight}%` }}
            >
                {showTextOnBottom && <span>{evalText}</span>}
            </div>
        </div>
    );
    
};
export default EvaluationBar;