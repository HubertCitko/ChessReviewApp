
import MoveIcon from './MoveIcon';

const MovesCounts = ({ moveNumbers, color, isWhite }) => {
    var textColor = "text-gray-300";

    if ((color == "White" && isWhite) || color == "Black" && !isWhite)
        textColor = "text-[#b429f9]";
        
        

    return (
        <div className="w-full min-h-[290px] max-h-[290px] p-4 bg-[#191a24] flex flex-col rounded-lg">
            
            <strong className={`text-[13px] ${textColor} mb-2 text-center`}>{color} Moves</strong>

            <div className="w-full h-[220px]">
                {Object.entries(moveNumbers).map(([key, value]) => (
                    <li key={key} className="flex items-center justify-between text-gray-300">
                        <div className="flex items-center gap-5 p-0.5">
                            <MoveIcon classification={key} className="w-6 h-6" />
                            <strong className="text-gray-200">{value}</strong>
                        </div>
                        
                    </li>
                ))}
            </div>
        </div>
    );
};

export default MovesCounts;