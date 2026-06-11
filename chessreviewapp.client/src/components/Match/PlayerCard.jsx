const PlayerCard = ({ avatar, nickname, nationality, elo, time }) => (
    <div className="h-[75px] bg-[#454655] shrink-0 rounded-lg flex flex-row">
        <div className="shrink-0 pl-4 flex flex-col items-center justify-center">
            <img src={avatar} alt={`${nickname} avatar`} className="h-3/4 rounded border-2 border-[#b429f9]" />
        </div>
        <div className="shrink-0 p-4 flex items-center flex-col justify-center text-lg font-semibold">
            <div className="flex items-center">
                <p>{nickname}</p>
                <p className="ml-2 font-normal text-base">{nationality}</p>
            </div>
            <div className="shrink-0 border border-[#b429f9] rounded w-1/2 text-center mt-1 text-sm font-normal mr-auto">
                {elo}
            </div>
        </div>
        <div className="shrink-0 ml-auto mr-5 flex items-center justify-center">
            <div className="border border-[#b429f9] rounded flex items-center justify-center p-2 w-auto min-w-[80px] mr-2">
                <p className="text-lg">{time}</p>
            </div>
        </div>
    </div>
);

export default PlayerCard;