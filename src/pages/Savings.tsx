import React, { useState } from 'react';
import { PiggyBank, Calculator, Target, ArrowRight, ShieldCheck, Sparkles, CheckCircle2, Clock, DollarSign, ListOrdered } from 'lucide-react';

export const Savings: React.FC = () => {
  // Goals State
  const [selectedGoal, setSelectedGoal] = useState<'mantolama' | 'cati' | 'asansor' | 'gunes'>('mantolama');
  const [currentSavings, setCurrentSavings] = useState(28500);
  const [extraMonthlyDuePerUnit, setExtraMonthlyDuePerUnit] = useState(1100);
  const totalUnits = 12;

  const goalsConfig = {
    mantolama: {
      title: 'Dış Cephe Isı Yalıtımı (Mantolama)',
      target: 120000,
      description: '%35 doğalgaz tasarrufu ve binaların ömrünün uzatılması amaçlanmaktadır.'
    },
    cati: {
      title: 'Çatı Yalıtımı ve Kiremit Aktarma',
      target: 65000,
      description: 'Yağmur sızmalarının önlenmesi ve çatı katı ısı izolasyonu.'
    },
    asansor: {
      title: 'Asansör Çift Hızlı Motor Yenileme',
      target: 85000,
      description: 'Mavi etiket standartlarına uyum ve yüksek enerji verimliliği.'
    },
    gunes: {
      title: 'Çatı GES (Güneş Enerjisi Santrali)',
      target: 150000,
      description: 'Ortak alan elektriğinin bedavaya getirilmesi ve şebekeye satış imkanı.'
    }
  };

  const currentGoal = goalsConfig[selectedGoal];
  const remainingTarget = Math.max(0, currentGoal.target - currentSavings);

  // Financial Math
  const monthlyExtraIncomeAllUnits = extraMonthlyDuePerUnit * totalUnits;
  const monthsNeeded = monthlyExtraIncomeAllUnits > 0 ? Math.ceil(remainingTarget / monthlyExtraIncomeAllUnits) : 0;

  // 6 Pre-calculated Scenarios
  const scenarios = [
    {
      id: 1,
      title: '7 Ay Hızlı Tamamlama Planı',
      months: 7,
      badge: 'Popüler & Önerilen',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      monthlyPerUnit: Math.ceil(remainingTarget / (7 * totalUnits)),
      description: 'Daire sahiplerini aşırı zorlamadan 7 ayda projenin tamamlanmasını sağlar.'
    },
    {
      id: 2,
      title: '2 Ay Acil Yoğun Ödeme Planı',
      months: 2,
      badge: 'Hızlı İhale / Acil',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      monthlyPerUnit: Math.ceil(remainingTarget / (2 * totalUnits)),
      description: 'Yüksek taksit ile 2 ay içinde parayı toplayıp ihale sürecini hemen başlatır.'
    },
    {
      id: 3,
      title: '12 Ay Rahat ve Yaygın Ödeme Planı',
      months: 12,
      badge: 'Düşük Taksit',
      badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
      monthlyPerUnit: Math.ceil(remainingTarget / (12 * totalUnits)),
      description: 'Aylık ödeme tutarını minimum seviyede tutarak 1 yıla yayar.'
    },
    {
      id: 4,
      title: '5 Ay Dengeli Orta Vadeli Plan',
      months: 5,
      badge: 'Dengeli',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      monthlyPerUnit: Math.ceil(remainingTarget / (5 * totalUnits)),
      description: 'Hem bütçeyi yormaz hem de 5 ay gibi kısa bir sürede projeyi bitirir.'
    },
    {
      id: 5,
      title: '18 Ay Düşük Taksitli Uzun Vadeli Plan',
      months: 18,
      badge: 'Uzun Vade',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      monthlyPerUnit: Math.ceil(remainingTarget / (18 * totalUnits)),
      description: '1.5 yıllık esnek taksit imkanı ile aidat yükünü hafifletir.'
    },
    {
      id: 6,
      title: '1 Ay Peşin Tek Seferlik Ödeme',
      months: 1,
      badge: 'Tek Seferlik Toplu',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      monthlyPerUnit: Math.ceil(remainingTarget / (1 * totalUnits)),
      description: 'Tek taksitte tüm tutarı toplayıp anında imalata başlama teklifidir.'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Talep & Birikim Planı (6 Senaryo Simülasyonu)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Gelecek büyük projeler için süre, ödeme tutarı ve daire başı teklif senaryoları.
          </p>
        </div>
      </div>

      {/* Goal Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(Object.keys(goalsConfig) as Array<keyof typeof goalsConfig>).map((key) => {
          const isSelected = selectedGoal === key;
          const item = goalsConfig[key];

          return (
            <button
              key={key}
              onClick={() => setSelectedGoal(key)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                  : 'bg-white text-slate-800 border-slate-100 hover:border-slate-300'
              }`}
            >
              <Target className={`w-5 h-5 mb-2 ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`} />
              <h4 className="text-xs font-bold leading-snug">{item.title}</h4>
              <p className={`text-[10px] mt-1 font-semibold ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                Hedef: {(item.target ?? 0).toLocaleString('tr-TR')} TL
              </p>
            </button>
          );
        })}
      </div>

      {/* Calculator Main Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sliders & Controls */}
        <div className="lg:col-span-2 p-6 bg-white rounded-2xl border border-slate-100 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">{currentGoal.title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{currentGoal.description}</p>
          </div>

          {/* Target Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-600">Mevcut Kasadaki Birikim: {(currentSavings ?? 0).toLocaleString('tr-TR')} TL</span>
              <span className="text-emerald-600">Hedef Proje Bütçesi: {(currentGoal.target ?? 0).toLocaleString('tr-TR')} TL</span>
            </div>
            <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round(((currentSavings ?? 0) / (currentGoal.target || 1)) * 100))}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 text-right font-medium">
              Toplanması Gereken Kalan Tutar: <span className="font-extrabold text-slate-900">{(remainingTarget ?? 0).toLocaleString('tr-TR')} TL</span>
            </p>
          </div>

          {/* Interactive Custom Calculator */}
          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <Calculator className="w-4 h-4 text-emerald-600" />
              <span>Özel Daire Başı Ek Aidat Simülatörü</span>
            </h4>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-2">
              {[250, 500, 750, 1100, 1500, 2000].map((val) => (
                <button
                  key={val}
                  onClick={() => setExtraMonthlyDuePerUnit(val)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors ${
                    extraMonthlyDuePerUnit === val
                      ? 'bg-emerald-500 text-slate-950 shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  +{val} TL / Ay
                </button>
              ))}
            </div>

            <div>
              <input
                type="range"
                min={100}
                max={5000}
                step={50}
                value={extraMonthlyDuePerUnit}
                onChange={(e) => setExtraMonthlyDuePerUnit(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-500 font-medium mt-1">
                <span>+100 TL</span>
                <span>Daire Başı Seçilen Ek Katkı: <strong className="text-slate-900 font-bold">{extraMonthlyDuePerUnit.toLocaleString('tr-TR')} TL</strong></span>
                <span>+5,000 TL</span>
              </div>
            </div>
          </div>
        </div>

        {/* Narrative Outcome Card */}
        <div className="p-6 bg-slate-900 text-white rounded-2xl shadow-lg space-y-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-xl" />

          <div className="space-y-4">
            <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-400 font-bold text-[10px] rounded-full inline-block uppercase">
              Simüle Edilen Tahmini Süre
            </span>

            <div className="space-y-1">
              <div className="text-4xl font-extrabold text-white">{monthsNeeded} Ay</div>
              <p className="text-xs text-slate-300 font-medium">içinde hedef bütçeye tam ulaşılıyor.</p>
            </div>

            <div className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700/80 text-xs text-slate-200 leading-relaxed space-y-2">
              <p className="font-semibold text-emerald-400">Canlı Hesap Özeti:</p>
              <p>
                Apartmandaki <strong>{totalUnits} dairenin</strong> her birinden aylık ek <strong>{extraMonthlyDuePerUnit.toLocaleString('tr-TR')} TL</strong> toplandığında, kasaya her ay <strong>{(monthlyExtraIncomeAllUnits ?? 0).toLocaleString('tr-TR')} TL</strong> aktarılacaktır.
              </p>
              <p>
                Böylece <strong>{currentGoal.title}</strong> için kalan <strong>{(remainingTarget ?? 0).toLocaleString('tr-TR')} TL</strong> tutar tam <strong>{monthsNeeded} ay sonra</strong> eksiksiz tamamlanacaktır.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-400 flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Fonlar ayrı şeffaf birikim hesabında toplanır.</span>
          </div>
        </div>
      </div>

      {/* 5-6 Scenario Offers List */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6">
        <div className="flex items-center space-x-3 pb-4 border-b border-slate-100">
          <ListOrdered className="w-5 h-5 text-indigo-600" />
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Talep Karşılama Senaryo ve Teklif Seçenekleri</h3>
            <p className="text-xs text-slate-500">
              Aşağıdaki 6 hazır senaryodan birini inceleyebilir ve tıklayarak simülatöre aktarabilirsiniz.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map((sc) => {
            const isSelected = extraMonthlyDuePerUnit === sc.monthlyPerUnit;

            return (
              <div
                key={sc.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-emerald-400'
                    : 'bg-slate-50 hover:bg-white text-slate-800 border-slate-200'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`px-2.5 py-0.5 text-[10px] font-extrabold rounded-full border ${sc.badgeColor}`}>
                      {sc.badge}
                    </span>
                    <span className={`text-xs font-black ${isSelected ? 'text-emerald-400' : 'text-slate-900'}`}>
                      {sc.months} AY SÜRE
                    </span>
                  </div>

                  <h4 className="text-sm font-extrabold">{sc.title}</h4>
                  <p className={`text-xs leading-relaxed ${isSelected ? 'text-slate-300' : 'text-slate-600'}`}>
                    {sc.description}
                  </p>
                </div>

                <div className={`p-3 rounded-xl space-y-1 text-xs border ${isSelected ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200/80'}`}>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Daire Başı Katkı:</span>
                    <span className="font-extrabold text-emerald-500">{sc.monthlyPerUnit.toLocaleString('tr-TR')} TL / Ay</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Aylık Kasa Girdisi:</span>
                    <span className="font-bold">{(sc.monthlyPerUnit * totalUnits).toLocaleString('tr-TR')} TL</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200/40">
                    <span className="text-slate-400">Hedef Bütçeye Ulaşma:</span>
                    <span className="font-bold text-amber-400">{sc.months} Ay Sonra</span>
                  </div>
                </div>

                <button
                  onClick={() => setExtraMonthlyDuePerUnit(sc.monthlyPerUnit)}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                    isSelected
                      ? 'bg-emerald-500 text-slate-950 font-black'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isSelected ? 'Seçili Senaryo' : 'Bu Senaryoyu Simüle Et'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
