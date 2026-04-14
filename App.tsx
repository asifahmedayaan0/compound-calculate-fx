import React, { useState, useRef } from 'react';
import { Calculator, Download, HelpCircle, Calendar as CalendarIcon } from 'lucide-react';
import { addYears, addMonths, addDays, differenceInDays, isWeekend, format } from 'date-fns';
import html2canvas from 'html2canvas';

export default function App() {
  const [currency, setCurrency] = useState('$');
  const [principal, setPrincipal] = useState<number | ''>('');
  const [rate, setRate] = useState<number | ''>('');
  const [rateType, setRateType] = useState('daily');
  const [years, setYears] = useState<number | ''>(0);
  const [months, setMonths] = useState<number | ''>(0);
  const [days, setDays] = useState<number | ''>(0);
  const [includeWeekends, setIncludeWeekends] = useState(true);
  const [reinvestRate, setReinvestRate] = useState(100);
  const [contributionType, setContributionType] = useState('None');
  const [contributionAmount, setContributionAmount] = useState<number | ''>('');
  const [contributionFreq, setContributionFreq] = useState('daily');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [result, setResult] = useState<any>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const handleCalculate = () => {
    const p = Number(principal) || 0;
    const r = Number(rate) || 0;
    const y = Number(years) || 0;
    const m = Number(months) || 0;
    const d = Number(days) || 0;

    if (p === 0 || (y === 0 && m === 0 && d === 0)) {
      alert("Please enter principal and duration.");
      return;
    }

    const start = new Date(startDate);
    let end = addYears(start, y);
    end = addMonths(end, m);
    end = addDays(end, d);

    const totalDays = differenceInDays(end, start);

    let currentBalance = p;
    let totalEarnedInterest = 0;
    let totalDeposits = 0;
    let totalWithdrawals = 0;

    let dailyRate = r / 100;
    if (rateType === 'monthly') dailyRate = dailyRate / (365.25 / 12);
    if (rateType === 'yearly') dailyRate = dailyRate / 365.25;
    if (rateType === 'weekly') dailyRate = dailyRate / 7;

    let currentDate = start;
    const dailyBreakdown = [];

    for (let i = 0; i < totalDays; i++) {
      currentDate = addDays(currentDate, 1);
      
      let isWorkingDay = !isWeekend(currentDate);
      let processToday = includeWeekends || isWorkingDay;

      let interestToday = 0;
      if (processToday) {
        interestToday = currentBalance * dailyRate;
        let reinvested = interestToday * (reinvestRate / 100);
        
        currentBalance += reinvested;
        totalEarnedInterest += interestToday;
      }

      if (contributionType !== 'None' && Number(contributionAmount) > 0) {
        let makeContribution = false;
        if (contributionFreq === 'daily' && processToday) makeContribution = true;
        else if (contributionFreq === 'weekly' && currentDate.getDay() === 1) makeContribution = true;
        else if (contributionFreq === 'monthly' && currentDate.getDate() === 1) makeContribution = true;

        if (makeContribution) {
          const amt = Number(contributionAmount);
          if (contributionType === 'Deposits') {
            currentBalance += amt;
            totalDeposits += amt;
          } else if (contributionType === 'Withdrawals') {
            currentBalance -= amt;
            totalWithdrawals += amt;
          }
        }
      }

      dailyBreakdown.push({
        date: format(currentDate, "dd MMM ''yy"),
        earnings: interestToday,
        totalEarnings: totalEarnedInterest,
        balance: currentBalance
      });
    }

    setResult({
      principal: p,
      totalInterest: totalEarnedInterest,
      totalDeposits,
      totalWithdrawals,
      finalBalance: currentBalance,
      endDate: format(end, 'MMM dd, yyyy'),
      totalDays,
      dailyBreakdown
    });
  };

  const downloadResult = async () => {
    if (!resultRef.current) return;
    try {
      const canvas = await html2canvas(resultRef.current, {
        backgroundColor: '#1e2329',
        scale: 2,
      });
      const image = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = image;
      link.download = 'compound-interest-result.png';
      link.click();
    } catch (error) {
      console.error('Error generating image:', error);
      alert('Failed to download result.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-4 sm:p-6 flex flex-col items-center">
      <div className="w-full max-w-md">
        
        {/* Main Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl">
          
          {/* Currency */}
          <div className="mb-5">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Currency</label>
            <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700/50">
              {['$', '€', '£', '₹', '¥', ''].map((c, i) => (
                <button
                  key={i}
                  className={`flex-1 py-2 text-center rounded-lg transition-all duration-200 text-sm font-medium ${
                    currency === c 
                      ? 'bg-indigo-500 text-white shadow-md' 
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                  }`}
                  onClick={() => setCurrency(c)}
                >
                  {c || '\u00A0'}
                </button>
              ))}
            </div>
          </div>

          {/* Principal */}
          <div className="mb-5">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Principal amount</label>
            <div className="flex rounded-xl overflow-hidden border border-slate-700 bg-slate-800 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition-all">
              <span className="bg-slate-800/50 px-4 py-3 text-slate-400 border-r border-slate-700 font-medium">{currency || '$'}</span>
              <input
                type="number"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value ? Number(e.target.value) : '')}
                className="flex-1 bg-transparent text-white px-4 py-3 outline-none w-full font-medium placeholder-slate-600"
                placeholder="0.00"
              />
            </div>
          </div>

          {/* Interest Rate */}
          <div className="mb-5">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Interest rate</label>
            <div className="flex gap-3">
              <div className="flex flex-1 rounded-xl overflow-hidden border border-slate-700 bg-slate-800 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition-all">
                <input
                  type="number"
                  value={rate}
                  onChange={(e) => setRate(e.target.value ? Number(e.target.value) : '')}
                  className="flex-1 bg-transparent text-white px-4 py-3 outline-none w-full font-medium placeholder-slate-600"
                  placeholder="0.00"
                />
                <span className="bg-slate-800/50 px-4 py-3 text-slate-400 border-l border-slate-700 font-medium">%</span>
              </div>
              <div className="flex-1 rounded-xl overflow-hidden border border-slate-700 bg-slate-800 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition-all">
                <select
                  value={rateType}
                  onChange={(e) => setRateType(e.target.value)}
                  className="w-full bg-transparent text-slate-200 px-4 py-3 outline-none appearance-none font-medium cursor-pointer"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>
          </div>

          {/* Duration */}
          <div className="mb-5 flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Years</label>
              <input
                type="number"
                value={years}
                onChange={(e) => setYears(e.target.value ? Number(e.target.value) : '')}
                className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all font-medium"
                placeholder="0"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Months</label>
              <input
                type="number"
                value={months}
                onChange={(e) => setMonths(e.target.value ? Number(e.target.value) : '')}
                className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all font-medium"
                placeholder="0"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Days</label>
              <input
                type="number"
                value={days}
                onChange={(e) => setDays(e.target.value ? Number(e.target.value) : '')}
                className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all font-medium"
                placeholder="0"
              />
            </div>
          </div>

          {/* Include days & Reinvest */}
          <div className="mb-6 flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Include Weekends?</label>
              <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700/50">
                <button
                  className={`flex-1 py-2 text-center rounded-lg transition-all duration-200 text-sm font-medium ${
                    includeWeekends ? 'bg-indigo-500 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                  }`}
                  onClick={() => setIncludeWeekends(true)}
                >
                  Yes
                </button>
                <button
                  className={`flex-1 py-2 text-center rounded-lg transition-all duration-200 text-sm font-medium ${
                    !includeWeekends ? 'bg-indigo-500 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                  }`}
                  onClick={() => setIncludeWeekends(false)}
                >
                  No
                </button>
              </div>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Reinvest Rate</label>
              <div className="flex gap-2 items-center">
                <div className="flex-1 rounded-xl overflow-hidden border border-slate-700 bg-slate-800 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition-all">
                  <select
                    value={reinvestRate}
                    onChange={(e) => setReinvestRate(Number(e.target.value))}
                    className="w-full bg-transparent text-slate-200 px-4 py-2.5 outline-none appearance-none font-medium cursor-pointer"
                  >
                    <option value={100}>100%</option>
                    <option value={75}>75%</option>
                    <option value={50}>50%</option>
                    <option value={25}>25%</option>
                    <option value={0}>0%</option>
                  </select>
                </div>
                <HelpCircle size={18} className="text-slate-500 cursor-pointer hover:text-slate-300 transition-colors" />
              </div>
            </div>
          </div>

          <div className="h-px bg-slate-800 my-6 w-full"></div>

          {/* Additional Contributions */}
          <div className="mb-5">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Contributions <span className="text-slate-500 font-normal normal-case">(optional)</span>
            </label>
            <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700/50">
              {['None', 'Deposits', 'Withdrawals'].map((type) => (
                <button
                  key={type}
                  className={`flex-1 py-2 text-center rounded-lg transition-all duration-200 text-sm font-medium ${
                    contributionType === type ? 'bg-indigo-500 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                  }`}
                  onClick={() => setContributionType(type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Conditional Contribution Fields */}
          {contributionType !== 'None' && (
            <div className="mb-6 flex gap-3 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
              <div className="flex-1">
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Amount</label>
                <div className="flex rounded-lg overflow-hidden border border-slate-700 bg-slate-800 focus-within:border-indigo-500 transition-all">
                  <span className="bg-slate-800/50 px-3 py-2 text-slate-400 border-r border-slate-700 text-sm font-medium">{currency || '$'}</span>
                  <input
                    type="number"
                    value={contributionAmount}
                    onChange={(e) => setContributionAmount(e.target.value ? Number(e.target.value) : '')}
                    className="flex-1 bg-transparent text-white px-3 py-2 outline-none w-full text-sm font-medium"
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="flex-1">
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Frequency</label>
                <select
                  value={contributionFreq}
                  onChange={(e) => setContributionFreq(e.target.value)}
                  className="w-full bg-slate-800 text-slate-200 px-3 py-2 rounded-lg border border-slate-700 outline-none text-sm font-medium cursor-pointer"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>
          )}

          <div className="h-px bg-slate-800 my-6 w-full"></div>

          {/* Start Date & Calculate */}
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="w-full sm:flex-1">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Start date <button className="text-indigo-400 hover:text-indigo-300 hover:underline ml-1 normal-case font-normal" onClick={() => setStartDate(new Date().toISOString().split('T')[0])}>(today)</button>
              </label>
              <div className="flex rounded-xl overflow-hidden border border-slate-700 bg-slate-800 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition-all px-4 py-3 items-center">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="flex-1 bg-transparent text-slate-200 outline-none w-full font-medium"
                  style={{ colorScheme: 'dark' }}
                />
                <CalendarIcon size={18} className="text-slate-500 ml-2" />
              </div>
            </div>
            <div className="w-full sm:flex-1">
              <button
                onClick={handleCalculate}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white py-3 px-6 rounded-xl flex items-center justify-center gap-2 font-bold shadow-lg shadow-emerald-500/20 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <Calculator size={20} /> Calculate
              </button>
            </div>
          </div>
        </div>

        {/* Results Area */}
        <div className="mt-8">
          {!result ? (
            <div className="bg-slate-900/50 text-slate-500 text-sm font-medium text-center py-3 px-6 rounded-xl border border-slate-800/50 w-max mx-auto">
              Results will appear here
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div 
                ref={resultRef} 
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500"></div>
                <h3 className="text-2xl font-bold text-white mb-8 text-center tracking-tight">Calculation Summary</h3>
                
                <div className="space-y-5">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <span className="text-slate-400 font-medium">Initial Principal</span>
                    <span className="font-semibold text-lg text-slate-200">{currency}{result.principal.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                  </div>
                  
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <span className="text-slate-400 font-medium">Total Interest Earned</span>
                    <span className="font-semibold text-lg text-emerald-400">+{currency}{result.totalInterest.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                  </div>

                  {result.totalDeposits > 0 && (
                    <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                      <span className="text-slate-400 font-medium">Total Deposits</span>
                      <span className="font-semibold text-lg text-indigo-400">+{currency}{result.totalDeposits.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                    </div>
                  )}

                  {result.totalWithdrawals > 0 && (
                    <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                      <span className="text-slate-400 font-medium">Total Withdrawals</span>
                      <span className="font-semibold text-lg text-rose-400">-{currency}{result.totalWithdrawals.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-5">
                    <span className="text-slate-300 font-bold text-lg">Final Balance</span>
                    <div className="text-right">
                      <span className="font-bold text-4xl text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400 block mb-1">{currency}{result.finalBalance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                      <span className="text-xs font-medium text-slate-500">by {result.endDate} ({result.totalDays} days)</span>
                    </div>
                  </div>
                </div>

                {/* Daily Breakdown Table */}
                <div className="mt-12">
                  <div className="flex items-center justify-between mb-5">
                    <h4 className="text-lg font-bold text-white flex items-center gap-2">
                      <CalendarIcon size={20} className="text-indigo-400" />
                      Daily Breakdown
                    </h4>
                    <span className="text-xs font-bold bg-slate-800 text-slate-300 px-3 py-1.5 rounded-full border border-slate-700">
                      {result.totalDays} Days
                    </span>
                  </div>
                  
                  {/* Mobile View (Cards) */}
                  <div className="block sm:hidden space-y-4">
                    {result.dailyBreakdown.map((day: any, i: number) => (
                      <div key={i} className="bg-slate-800/50 p-5 rounded-2xl border border-slate-700/50 shadow-sm">
                        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-700/50">
                          <span className="text-slate-200 font-semibold text-sm">{day.date}</span>
                          <div className="text-right">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Balance</span>
                            <span className="text-emerald-400 font-mono font-bold">{currency}{day.balance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-end">
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Earnings</p>
                            <p className="text-slate-300 font-mono text-sm">+{currency}{day.earnings.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Total Earned</p>
                            <p className="text-indigo-400 font-mono text-sm font-medium">{currency}{day.totalEarnings.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                    {/* Mobile Total Card */}
                    <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-5 rounded-2xl border border-slate-700 shadow-xl mt-6">
                      <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-700">
                        <span className="text-white font-bold text-lg">Total</span>
                        <div className="text-right">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Final Balance</span>
                          <span className="text-emerald-400 font-mono font-bold text-xl">{currency}{result.finalBalance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                        </div>
                      </div>
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Interest</p>
                          <p className="text-indigo-400 font-mono font-bold text-lg">+{currency}{result.totalInterest.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Desktop View (Table) */}
                  <div className="hidden sm:block overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50 shadow-inner">
                    <table className="w-full text-sm text-right border-collapse">
                      <thead>
                        <tr className="bg-slate-800/80 text-xs uppercase tracking-wider text-slate-400">
                          <th className="py-4 px-5 text-left font-bold border-b border-slate-700/50 whitespace-nowrap">Date</th>
                          <th className="py-4 px-5 font-bold border-b border-slate-700/50">Earnings</th>
                          <th className="py-4 px-5 font-bold border-b border-slate-700/50">Total Earnings</th>
                          <th className="py-4 px-5 font-bold border-b border-slate-700/50">Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {result.dailyBreakdown.map((day: any, i: number) => (
                          <tr key={i} className="transition-colors hover:bg-slate-800/50 group">
                            <td className="py-3 px-5 text-left whitespace-nowrap text-slate-300 font-medium group-hover:text-white transition-colors">
                              {day.date}
                            </td>
                            <td className="py-3 px-5 text-slate-400 font-mono group-hover:text-slate-300 transition-colors">
                              {currency}{day.earnings.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </td>
                            <td className="py-3 px-5 text-indigo-400 font-mono font-medium opacity-90 group-hover:opacity-100 transition-colors">
                              {currency}{day.totalEarnings.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </td>
                            <td className="py-3 px-5 text-emerald-400 font-mono font-semibold group-hover:text-emerald-300 transition-colors">
                              {currency}{day.balance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </td>
                          </tr>
                        ))}
                        {/* Total Row */}
                        <tr className="bg-gradient-to-r from-slate-800 to-slate-900 border-t-2 border-slate-700">
                          <td className="py-5 px-5 text-left font-bold text-white text-base">Total</td>
                          <td className="py-5 px-5 font-bold text-slate-300 font-mono">
                            {currency}{result.totalInterest.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                          </td>
                          <td className="py-5 px-5 font-bold text-indigo-400 font-mono text-lg drop-shadow-md">
                            {currency}{result.totalInterest.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                          </td>
                          <td className="py-5 px-5 font-bold text-emerald-400 font-mono text-lg drop-shadow-md">
                            {currency}{result.finalBalance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <button 
                onClick={downloadResult} 
                className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white py-4 rounded-xl flex items-center justify-center gap-2 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <Download size={20} /> Download Result as Image
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
