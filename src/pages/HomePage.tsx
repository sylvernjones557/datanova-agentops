import { ArrowRight, CalendarClock, ClipboardList, Clock, Presentation, ShieldCheck, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../components/layouts/PublicLayout';
import { api } from '../services/api';
import { EVALUATION_CRITERIA, PRESENTATION_FORMAT, type PublicEventInfo } from '../types/datanova';

export function HomePage() {
  const [info, setInfo] = useState<PublicEventInfo | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    api
      .getPublicEventInfo()
      .then(setInfo)
      .catch(() => {
        // Fallback defaults if offline
      });
  }, []);

  const eventName = info?.eventName || 'DATA NOVA';
  const category = info?.eventCategory || 'Project Presentation';
  const duration = info ? `${info.eventStartTime} – ${info.eventEndTime}` : '10:00 AM – 11:30 AM';
  const presWindow = info
    ? `${info.presentationStartTime} – ${info.presentationEndTime}`
    : '10:15 AM – 11:05 AM';
  const maxTeamSize = info?.maximumTeamSize || 2;
  const registrationOpen = info ? info.registrationOpen : true;

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="bg-[#421C70] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <p className="text-xs sm:text-sm font-semibold text-[#E3EF70] tracking-wide">
                {category} · Single Physical Presentation Round
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
                {eventName}
              </h1>

              <p className="text-base sm:text-lg text-[#F0E8FA]/90 max-w-2xl leading-relaxed">
                {info?.eventInformation ||
                  'Register your two-member team, submit your project presentation deck for judge reference, and present live on campus before Judge 1 and Judge 2.'}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/register"
                  className="min-h-[50px] px-7 py-3 rounded-full bg-[#E3EF70] text-[#301052] font-bold text-sm sm:text-base hover:bg-[#d7e556] transition-colors inline-flex items-center gap-2 shadow-sm whitespace-nowrap"
                >
                  <span>{registrationOpen ? 'Register Your Team' : 'Registration Closed'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/judge/login"
                  className="min-h-[50px] px-6 py-3 rounded-full bg-[#58259A] text-white font-semibold text-sm sm:text-base hover:bg-[#7134AC] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 text-[#E3EF70]" />
                  <span>Judge Sign In</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 flex">
              <div className="w-full rounded-3xl overflow-hidden bg-[#301052] border border-[#7134AC]/50 shadow-lg flex items-center justify-center min-h-[240px]">
                {!imgFailed ? (
                  <img
                    src="/src/assets/images/datanova_hero_stage_1796316365864.jpg"
                    alt="DATA NOVA geometric purple and lime stage composition"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-8 text-center space-y-2">
                    <Presentation className="w-12 h-12 text-[#E3EF70] mx-auto" />
                    <p className="text-lg font-extrabold text-white">{eventName}</p>
                    <p className="text-xs text-[#BDA9D4]">{category}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Key Event Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-white/15">
            <div className="rounded-2xl bg-[#301052]/80 px-5 py-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#BDA9D4]">
                <CalendarClock className="w-4 h-4 text-[#E3EF70]" />
                <span>Event Duration</span>
              </div>
              <p className="text-base sm:text-lg font-bold text-white mt-1.5 tabular-nums">{duration}</p>
            </div>

            <div className="rounded-2xl bg-[#301052]/80 px-5 py-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#BDA9D4]">
                <Clock className="w-4 h-4 text-[#E3EF70]" />
                <span>Presentation Window</span>
              </div>
              <p className="text-base sm:text-lg font-bold text-white mt-1.5 tabular-nums">{presWindow}</p>
            </div>

            <div className="rounded-2xl bg-[#301052]/80 px-5 py-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#BDA9D4]">
                <Users className="w-4 h-4 text-[#E3EF70]" />
                <span>Team Size</span>
              </div>
              <p className="text-base sm:text-lg font-bold text-white mt-1.5 tabular-nums">
                {maxTeamSize} Participants
              </p>
            </div>

            <div className="rounded-2xl bg-[#301052]/80 px-5 py-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#BDA9D4]">
                <ClipboardList className="w-4 h-4 text-[#E3EF70]" />
                <span>Evaluation Panel</span>
              </div>
              <p className="text-base sm:text-lg font-bold text-white mt-1.5">Judge 1 &amp; Judge 2</p>
            </div>
          </div>
        </div>
      </section>

      {/* Format & Evaluation Rubric */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-8 shadow-xs space-y-5">
            <div>
              <h2 className="text-2xl font-extrabold text-[#301052]">Presentation Format</h2>
              <p className="text-sm text-[#421C70]/75 mt-1">
                Each approved team receives 5 minutes in a single physical round.
              </p>
            </div>

            <div className="divide-y divide-[#F0E8FA]">
              {PRESENTATION_FORMAT.map((step, idx) => (
                <div key={step.phase} className="py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-[#F0E8FA] text-[#58259A] font-bold text-sm flex items-center justify-center tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="text-sm font-bold text-[#301052]">{step.phase}</span>
                  </div>
                  <span className="text-sm font-bold text-[#58259A] tabular-nums">{step.duration}</span>
                </div>
              ))}
            </div>

            <p className="text-xs text-[#421C70]/75 leading-relaxed pt-2">
              Your uploaded PPT is collected during registration for documentation and judge reference only. Projects are presented physically on campus.
            </p>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-[#301052]">Evaluation Criteria</h2>
                <p className="text-sm text-[#421C70]/75 mt-1">
                  Both Judge 1 and Judge 2 independently score each team out of 100 marks.
                </p>
              </div>
              <span className="text-lg font-extrabold text-[#421C70] tabular-nums shrink-0">
                100 Marks
              </span>
            </div>

            <div className="divide-y divide-[#F0E8FA]">
              {EVALUATION_CRITERIA.map((criterion) => (
                <div key={criterion.key} className="py-3.5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-[#301052]">{criterion.label}</p>
                    <p className="text-xs text-[#421C70]/70 mt-0.5">{criterion.description}</p>
                  </div>
                  <span className="text-base font-extrabold text-[#58259A] tabular-nums shrink-0">
                    {criterion.maxMarks}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
