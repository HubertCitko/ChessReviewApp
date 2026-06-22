import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const MatchChart = ({ chartData }) => {
    console.log("Dane w wykresie:", chartData);
    return (
        <div className="w-full min-h-[300px] max-h-[300px] border border-[#b429f9] rounded-lg p-4 bg-[#191a24] flex flex-col">
            <h3 className="text-gray-400 text-sm mb-4 text-center">Game Evaluation</h3>

            <div className="w-full flex-1 min-h-0 min-w-0 relative">
                <ResponsiveContainer width="100%" height={220} minWidth={1} minHeight={1}>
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
                            contentStyle={{ backgroundColor: '#2b2d42', borderColor: '#b429f9', color: '#fff' }}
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
    );
};

export default MatchChart;