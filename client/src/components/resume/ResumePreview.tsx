import type { ResumeData } from '../../types';
import { splitBulletLines } from '../../utils/resumeDefaults';

export function ResumePreview({ resume, scale = 1 }: { resume: ResumeData; scale?: number }) {
  const { template } = resume;

  const content =
    template === 'minimal-ats' ? (
      <MinimalAtsTemplate resume={resume} />
    ) : template === 'software-developer' ? (
      <SoftwareDeveloperTemplate resume={resume} />
    ) : template === 'fresh-graduate' ? (
      <FreshGraduateTemplate resume={resume} />
    ) : (
      <ModernProfessionalTemplate resume={resume} />
    );

  if (scale === 1) {
    return <div className="a4-paper">{content}</div>;
  }

  return (
    <div
      className="relative overflow-hidden mx-auto"
      style={{
        width: `calc(210mm * ${scale})`,
        minHeight: `calc(297mm * ${scale})`,
      }}
    >
      <div
        className="a4-paper origin-top-left"
        style={{
          transform: `scale(${scale})`,
          position: 'relative',
        }}
      >
        {content}
      </div>
    </div>
  );
}

function sectionHasSkills(resume: ResumeData) {
  const s = resume.skills;
  return (
    s.languages.length > 0 ||
    s.technical.length > 0 ||
    s.frameworks.length > 0 ||
    s.tools.length > 0 ||
    s.soft.length > 0
  );
}

function SkillRows({ resume, labelClass = 'font-semibold text-slate-900' }: { resume: ResumeData; labelClass?: string }) {
  const rows: [string, string[]][] = [
    ['Languages', resume.skills.languages],
    ['Technical Skills', resume.skills.technical],
    ['Frameworks & Libraries', resume.skills.frameworks],
    ['Tools & Platforms', resume.skills.tools],
    ['Soft Skills', resume.skills.soft],
  ].filter(([, arr]) => arr.length > 0) as [string, string[]][];

  return (
    <div className="space-y-1 text-[11px] leading-relaxed text-slate-700">
      {rows.map(([label, items]) => (
        <p key={label}>
          <span className={labelClass}>{label}: </span>
          {items.join(', ')}
        </p>
      ))}
    </div>
  );
}

function ModernProfessionalTemplate({ resume }: { resume: ResumeData }) {
  const p = resume.personalInfo;
  const contacts = [p.email, p.phone, p.location].filter(Boolean);
  const links = [p.linkedin, p.github, p.portfolio].filter(Boolean);
  const certs = resume.certifications.filter((c) => c.name && c.type === 'certification');
  const achs = resume.certifications.filter((c) => c.name && c.type !== 'certification');

  return (
    <div className="flex flex-col min-h-[297mm] text-slate-800" style={{ fontFamily: 'Inter, sans-serif' }}>
      <header className="bg-[#0f2544] text-white px-10 py-7">
        <h1 className="text-[26px] font-bold tracking-tight leading-tight">
          {p.fullName || 'Your Full Name'}
        </h1>
        {contacts.length > 0 && (
          <p className="text-[11px] text-slate-200 mt-2">{contacts.join('  •  ')}</p>
        )}
        {links.length > 0 && (
          <p className="text-[10.5px] text-indigo-200 mt-1">{links.join('  •  ')}</p>
        )}
      </header>

      <div className="px-10 py-7 space-y-5 flex-1">
        {p.summary && (
          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b46d9] border-b border-slate-200 pb-1 mb-2">
              Professional Summary
            </h2>
            <p className="text-[11px] leading-relaxed text-slate-700 whitespace-pre-line">{p.summary}</p>
          </section>
        )}

        {resume.experience.some((e) => e.jobTitle || e.company || e.responsibilities) && (
          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b46d9] border-b border-slate-200 pb-1 mb-2.5">
              Experience
            </h2>
            <div className="space-y-3.5">
              {resume.experience
                .filter((e) => e.jobTitle || e.company || e.responsibilities)
                .map((exp, idx) => {
                  const bullets = [...splitBulletLines(exp.responsibilities), ...splitBulletLines(exp.achievements)];
                  return (
                    <div key={exp.id || idx}>
                      <div className="flex justify-between items-baseline gap-4">
                        <h3 className="text-[12px] font-bold text-[#0f2544]">
                          {[exp.jobTitle, exp.company].filter(Boolean).join(' — ')}
                        </h3>
                        {exp.duration && (
                          <span className="text-[10.5px] italic text-slate-500 shrink-0">{exp.duration}</span>
                        )}
                      </div>
                      {exp.location && <p className="text-[10px] text-slate-500">{exp.location}</p>}
                      {bullets.length > 0 && (
                        <ul className="list-disc ml-4 mt-1.5 space-y-1 text-[11px] leading-snug text-slate-700">
                          {bullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
            </div>
          </section>
        )}

        {resume.projects.some((pr) => pr.title || pr.description) && (
          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b46d9] border-b border-slate-200 pb-1 mb-2.5">
              Projects
            </h2>
            <div className="space-y-3">
              {resume.projects
                .filter((pr) => pr.title || pr.description)
                .map((pr, idx) => {
                  const bullets = [...splitBulletLines(pr.description), ...splitBulletLines(pr.achievements)];
                  return (
                    <div key={pr.id || idx}>
                      <div className="flex justify-between items-baseline gap-4">
                        <h3 className="text-[12px] font-bold text-[#0f2544]">
                          {pr.title || 'Project'}
                          {pr.role && <span className="font-normal text-slate-600"> ({pr.role})</span>}
                        </h3>
                        {pr.technologies && (
                          <span className="text-[10px] italic text-slate-500 text-right">{pr.technologies}</span>
                        )}
                      </div>
                      {bullets.length > 0 && (
                        <ul className="list-disc ml-4 mt-1 space-y-1 text-[11px] leading-snug text-slate-700">
                          {bullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      )}
                      {pr.link && <p className="text-[10px] text-[#5b46d9] mt-1">{pr.link}</p>}
                    </div>
                  );
                })}
            </div>
          </section>
        )}

        {resume.education.some((e) => e.degree || e.institution) && (
          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b46d9] border-b border-slate-200 pb-1 mb-2.5">
              Education
            </h2>
            <div className="space-y-2.5">
              {resume.education
                .filter((e) => e.degree || e.institution)
                .map((edu, idx) => (
                  <div key={edu.id || idx}>
                    <div className="flex justify-between items-baseline gap-4">
                      <h3 className="text-[12px] font-bold text-[#0f2544]">{edu.degree || 'Degree'}</h3>
                      {edu.graduationYear && (
                        <span className="text-[10.5px] italic text-slate-500 shrink-0">{edu.graduationYear}</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {[edu.institution, edu.grade ? `Score: ${edu.grade}` : ''].filter(Boolean).join('  •  ')}
                    </p>
                    {edu.coursework && (
                      <p className="text-[10.5px] text-slate-700 mt-0.5">
                        <span className="font-medium">Coursework:</span> {edu.coursework}
                      </p>
                    )}
                  </div>
                ))}
            </div>
          </section>
        )}

        {sectionHasSkills(resume) && (
          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b46d9] border-b border-slate-200 pb-1 mb-2">
              Skills
            </h2>
            <SkillRows resume={resume} labelClass="font-semibold text-[#0f2544]" />
          </section>
        )}

        {certs.length > 0 && (
          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b46d9] border-b border-slate-200 pb-1 mb-2">
              Certifications
            </h2>
            <ul className="list-disc ml-4 space-y-1 text-[11px] text-slate-700">
              {certs.map((c, i) => (
                <li key={c.id || i}>
                  <span className="font-semibold text-slate-900">{c.name}</span>
                  {[c.issuer, c.year, c.details].filter(Boolean).length > 0 &&
                    ` — ${[c.issuer, c.year, c.details].filter(Boolean).join(' · ')}`}
                </li>
              ))}
            </ul>
          </section>
        )}

        {achs.length > 0 && (
          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b46d9] border-b border-slate-200 pb-1 mb-2">
              Achievements & Activities
            </h2>
            <ul className="list-disc ml-4 space-y-1 text-[11px] text-slate-700">
              {achs.map((a, i) => (
                <li key={a.id || i}>
                  <span className="font-semibold text-slate-900">{a.name}</span>
                  {[a.issuer, a.year, a.details].filter(Boolean).length > 0 &&
                    ` — ${[a.issuer, a.year, a.details].filter(Boolean).join(' · ')}`}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function MinimalAtsTemplate({ resume }: { resume: ResumeData }) {
  const p = resume.personalInfo;
  const contacts = [p.email, p.phone, p.location].filter(Boolean);
  const links = [p.linkedin, p.github, p.portfolio].filter(Boolean);
  const certs = resume.certifications.filter((c) => c.name && c.type === 'certification');
  const achs = resume.certifications.filter((c) => c.name && c.type !== 'certification');

  return (
    <div
      className="px-11 py-10 space-y-4 text-slate-900 min-h-[297mm]"
      style={{ fontFamily: '"Source Serif 4", Georgia, serif' }}
    >
      <header className="text-center border-b-2 border-slate-900 pb-3">
        <h1 className="text-[26px] font-bold tracking-tight">{p.fullName || 'Your Full Name'}</h1>
        {contacts.length > 0 && <p className="text-[11px] mt-1">{contacts.join(' | ')}</p>}
        {links.length > 0 && <p className="text-[10.5px] text-slate-700 mt-0.5">{links.join(' | ')}</p>}
      </header>

      {p.summary && (
        <section>
          <h2 className="text-[11.5px] font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 mb-1.5">
            Professional Summary
          </h2>
          <p className="text-[11px] leading-relaxed whitespace-pre-line">{p.summary}</p>
        </section>
      )}

      {resume.experience.some((e) => e.jobTitle || e.company || e.responsibilities) && (
        <section>
          <h2 className="text-[11.5px] font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 mb-2">
            Experience
          </h2>
          <div className="space-y-3">
            {resume.experience
              .filter((e) => e.jobTitle || e.company || e.responsibilities)
              .map((exp, idx) => {
                const bullets = [...splitBulletLines(exp.responsibilities), ...splitBulletLines(exp.achievements)];
                return (
                  <div key={exp.id || idx}>
                    <div className="flex justify-between items-baseline gap-4">
                      <span className="text-[12px] font-bold">
                        {[exp.jobTitle, exp.company].filter(Boolean).join(', ')}
                      </span>
                      <span className="text-[10.5px] italic shrink-0">{exp.duration}</span>
                    </div>
                    {exp.location && <p className="text-[10.5px] italic text-slate-700">{exp.location}</p>}
                    {bullets.length > 0 && (
                      <ul className="list-disc ml-5 mt-1 space-y-0.5 text-[11px] leading-snug">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {resume.projects.some((pr) => pr.title || pr.description) && (
        <section>
          <h2 className="text-[11.5px] font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 mb-2">
            Projects
          </h2>
          <div className="space-y-2.5">
            {resume.projects
              .filter((pr) => pr.title || pr.description)
              .map((pr, idx) => {
                const bullets = [...splitBulletLines(pr.description), ...splitBulletLines(pr.achievements)];
                return (
                  <div key={pr.id || idx}>
                    <div className="flex justify-between items-baseline gap-4">
                      <span className="text-[12px] font-bold">
                        {pr.title}
                        {pr.role ? ` (${pr.role})` : ''}
                      </span>
                      <span className="text-[10.5px] italic text-slate-700">{pr.technologies}</span>
                    </div>
                    {bullets.length > 0 && (
                      <ul className="list-disc ml-5 mt-1 space-y-0.5 text-[11px] leading-snug">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                    {pr.link && <p className="text-[10px] text-slate-700 mt-0.5">{pr.link}</p>}
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {resume.education.some((e) => e.degree || e.institution) && (
        <section>
          <h2 className="text-[11.5px] font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 mb-2">
            Education
          </h2>
          <div className="space-y-2">
            {resume.education
              .filter((e) => e.degree || e.institution)
              .map((edu, idx) => (
                <div key={edu.id || idx}>
                  <div className="flex justify-between items-baseline gap-4">
                    <span className="text-[12px] font-bold">{edu.degree}</span>
                    <span className="text-[10.5px] italic shrink-0">{edu.graduationYear}</span>
                  </div>
                  <p className="text-[11px]">{[edu.institution, edu.grade].filter(Boolean).join(' — ')}</p>
                  {edu.coursework && <p className="text-[10.5px] text-slate-700">Coursework: {edu.coursework}</p>}
                </div>
              ))}
          </div>
        </section>
      )}

      {sectionHasSkills(resume) && (
        <section>
          <h2 className="text-[11.5px] font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 mb-1.5">
            Skills
          </h2>
          <SkillRows resume={resume} />
        </section>
      )}

      {(certs.length > 0 || achs.length > 0) && (
        <section>
          <h2 className="text-[11.5px] font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 mb-1.5">
            Certifications & Achievements
          </h2>
          <ul className="list-disc ml-5 space-y-0.5 text-[11px]">
            {[...certs, ...achs].map((c, i) => (
              <li key={c.id || i}>
                {[c.name, c.issuer, c.year, c.details].filter(Boolean).join(' — ')}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function SoftwareDeveloperTemplate({ resume }: { resume: ResumeData }) {
  const p = resume.personalInfo;
  const contacts = [p.email, p.phone, p.location].filter(Boolean);
  const links = [p.linkedin, p.github, p.portfolio].filter(Boolean);
  const certs = resume.certifications.filter((c) => c.name);

  return (
    <div className="px-10 py-9 space-y-4.5 min-h-[297mm] text-slate-800" style={{ fontFamily: 'Inter, sans-serif' }}>
      <header className="border-l-4 border-blue-600 pl-4 py-0.5">
        <h1 className="text-[27px] font-extrabold text-[#0b192c] tracking-tight">
          {p.fullName || 'Your Full Name'}
        </h1>
        {contacts.length > 0 && <p className="text-[11px] text-slate-600 mt-1">{contacts.join('  |  ')}</p>}
        {links.length > 0 && <p className="text-[10.5px] text-blue-700 font-medium mt-0.5">{links.join('  |  ')}</p>}
      </header>

      {p.summary && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-blue-700 border-b border-slate-200 pb-1 mb-1.5">
            Profile
          </h2>
          <p className="text-[11px] leading-relaxed whitespace-pre-line">{p.summary}</p>
        </section>
      )}

      {sectionHasSkills(resume) && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-blue-700 border-b border-slate-200 pb-1 mb-2">
            Technical Stack
          </h2>
          <div className="grid grid-cols-1 gap-1.5 text-[11px]">
            {(
              [
                ['Languages', resume.skills.languages],
                ['Frameworks', resume.skills.frameworks],
                ['Core / Tech', resume.skills.technical],
                ['Tools & DevOps', resume.skills.tools],
                ['Soft Skills', resume.skills.soft],
              ] as [string, string[]][]
            )
              .filter(([, arr]) => arr.length > 0)
              .map(([label, arr]) => (
                <div key={label} className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[#0b192c] w-28 shrink-0">{label}:</span>
                  {arr.map((skill) => (
                    <span
                      key={skill}
                      className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ))}
          </div>
        </section>
      )}

      {resume.experience.some((e) => e.jobTitle || e.company || e.responsibilities) && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-blue-700 border-b border-slate-200 pb-1 mb-2">
            Engineering Experience
          </h2>
          <div className="space-y-3">
            {resume.experience
              .filter((e) => e.jobTitle || e.company || e.responsibilities)
              .map((exp, idx) => {
                const bullets = [...splitBulletLines(exp.responsibilities), ...splitBulletLines(exp.achievements)];
                return (
                  <div key={exp.id || idx}>
                    <div className="flex justify-between items-baseline gap-4">
                      <h3 className="text-[12px] font-bold text-[#0b192c]">
                        {exp.jobTitle}
                        {exp.company && <span className="text-blue-700 font-semibold"> @ {exp.company}</span>}
                      </h3>
                      <span className="text-[10px] text-slate-500 font-medium shrink-0">{exp.duration}</span>
                    </div>
                    {exp.location && <p className="text-[10px] text-slate-500">{exp.location}</p>}
                    {bullets.length > 0 && (
                      <ul className="list-disc ml-4 mt-1 space-y-1 text-[11px] leading-snug">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {resume.projects.some((pr) => pr.title || pr.description) && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-blue-700 border-b border-slate-200 pb-1 mb-2">
            Selected Projects
          </h2>
          <div className="space-y-3">
            {resume.projects
              .filter((pr) => pr.title || pr.description)
              .map((pr, idx) => {
                const bullets = [...splitBulletLines(pr.description), ...splitBulletLines(pr.achievements)];
                return (
                  <div key={pr.id || idx} className="rounded-lg bg-slate-50/70 border border-slate-100 p-2.5">
                    <div className="flex justify-between items-baseline gap-4">
                      <h3 className="text-[12px] font-bold text-[#0b192c]">
                        {pr.title}
                        {pr.role && <span className="font-normal text-slate-500"> · {pr.role}</span>}
                      </h3>
                      {pr.technologies && (
                        <span className="text-[9.5px] font-semibold text-blue-700">{pr.technologies}</span>
                      )}
                    </div>
                    {bullets.length > 0 && (
                      <ul className="list-disc ml-4 mt-1 space-y-0.5 text-[11px] leading-snug">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                    {pr.link && <p className="text-[10px] text-blue-600 mt-1">{pr.link}</p>}
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {resume.education.some((e) => e.degree || e.institution) && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-blue-700 border-b border-slate-200 pb-1 mb-2">
            Education
          </h2>
          <div className="space-y-2">
            {resume.education
              .filter((e) => e.degree || e.institution)
              .map((edu, idx) => (
                <div key={edu.id || idx} className="flex justify-between items-baseline gap-4">
                  <div>
                    <h3 className="text-[12px] font-bold text-[#0b192c]">{edu.degree}</h3>
                    <p className="text-[11px] text-slate-600">
                      {[edu.institution, edu.grade].filter(Boolean).join(' • ')}
                    </p>
                    {edu.coursework && <p className="text-[10px] text-slate-500">Coursework: {edu.coursework}</p>}
                  </div>
                  <span className="text-[10.5px] text-slate-500 shrink-0">{edu.graduationYear}</span>
                </div>
              ))}
          </div>
        </section>
      )}

      {certs.length > 0 && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-blue-700 border-b border-slate-200 pb-1 mb-2">
            Certifications & Achievements
          </h2>
          <ul className="list-disc ml-4 space-y-1 text-[11px]">
            {certs.map((c, i) => (
              <li key={c.id || i}>
                <span className="font-semibold text-slate-900">{c.name}</span>
                {[c.issuer, c.year].filter(Boolean).length > 0 && ` — ${[c.issuer, c.year].filter(Boolean).join(' · ')}`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function FreshGraduateTemplate({ resume }: { resume: ResumeData }) {
  const p = resume.personalInfo;
  const contacts = [p.email, p.phone, p.location].filter(Boolean);
  const links = [p.linkedin, p.github, p.portfolio].filter(Boolean);
  const certs = resume.certifications.filter((c) => c.name && c.type === 'certification');
  const achs = resume.certifications.filter((c) => c.name && c.type !== 'certification');

  return (
    <div className="px-10 py-9 space-y-4.5 min-h-[297mm] text-slate-800" style={{ fontFamily: 'Inter, sans-serif' }}>
      <header className="text-center border-b-2 border-violet-600 pb-4">
        <h1 className="text-[26px] font-bold text-[#1e3a5f] tracking-tight">
          {p.fullName || 'Your Full Name'}
        </h1>
        {contacts.length > 0 && <p className="text-[11px] text-slate-600 mt-1.5">{contacts.join('  •  ')}</p>}
        {links.length > 0 && <p className="text-[10.5px] text-violet-700 mt-1">{links.join('  •  ')}</p>}
      </header>

      {p.summary && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-violet-700 border-b border-violet-100 pb-1 mb-1.5">
            Career Objective
          </h2>
          <p className="text-[11px] leading-relaxed whitespace-pre-line">{p.summary}</p>
        </section>
      )}

      {resume.education.some((e) => e.degree || e.institution) && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-violet-700 border-b border-violet-100 pb-1 mb-2">
            Education
          </h2>
          <div className="space-y-2.5">
            {resume.education
              .filter((e) => e.degree || e.institution)
              .map((edu, idx) => (
                <div key={edu.id || idx}>
                  <div className="flex justify-between items-baseline gap-4">
                    <h3 className="text-[12px] font-bold text-[#1e3a5f]">{edu.degree}</h3>
                    <span className="text-[10.5px] font-medium text-violet-700 shrink-0">{edu.graduationYear}</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {[edu.institution, edu.grade ? `CGPA / Score: ${edu.grade}` : ''].filter(Boolean).join('  •  ')}
                  </p>
                  {edu.coursework && (
                    <p className="text-[10.5px] text-slate-700 mt-0.5">
                      <span className="font-semibold">Relevant Coursework:</span> {edu.coursework}
                    </p>
                  )}
                </div>
              ))}
          </div>
        </section>
      )}

      {sectionHasSkills(resume) && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-violet-700 border-b border-violet-100 pb-1 mb-2">
            Skills
          </h2>
          <SkillRows resume={resume} labelClass="font-semibold text-[#1e3a5f]" />
        </section>
      )}

      {resume.projects.some((pr) => pr.title || pr.description) && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-violet-700 border-b border-violet-100 pb-1 mb-2">
            Academic & Personal Projects
          </h2>
          <div className="space-y-3">
            {resume.projects
              .filter((pr) => pr.title || pr.description)
              .map((pr, idx) => {
                const bullets = [...splitBulletLines(pr.description), ...splitBulletLines(pr.achievements)];
                return (
                  <div key={pr.id || idx}>
                    <div className="flex justify-between items-baseline gap-4">
                      <h3 className="text-[12px] font-bold text-[#1e3a5f]">
                        {pr.title}
                        {pr.role && <span className="font-normal text-slate-600"> ({pr.role})</span>}
                      </h3>
                      {pr.technologies && <span className="text-[10px] italic text-slate-500">{pr.technologies}</span>}
                    </div>
                    {bullets.length > 0 && (
                      <ul className="list-disc ml-4 mt-1 space-y-0.5 text-[11px] leading-snug">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                    {pr.link && <p className="text-[10px] text-violet-700 mt-0.5">{pr.link}</p>}
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {resume.experience.some((e) => e.jobTitle || e.company || e.responsibilities) && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-violet-700 border-b border-violet-100 pb-1 mb-2">
            Internships & Experience
          </h2>
          <div className="space-y-3">
            {resume.experience
              .filter((e) => e.jobTitle || e.company || e.responsibilities)
              .map((exp, idx) => {
                const bullets = [...splitBulletLines(exp.responsibilities), ...splitBulletLines(exp.achievements)];
                return (
                  <div key={exp.id || idx}>
                    <div className="flex justify-between items-baseline gap-4">
                      <h3 className="text-[12px] font-bold text-[#1e3a5f]">
                        {[exp.jobTitle, exp.company].filter(Boolean).join(' — ')}
                      </h3>
                      <span className="text-[10.5px] italic text-slate-500 shrink-0">{exp.duration}</span>
                    </div>
                    {bullets.length > 0 && (
                      <ul className="list-disc ml-4 mt-1 space-y-0.5 text-[11px] leading-snug">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {certs.length > 0 && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-violet-700 border-b border-violet-100 pb-1 mb-1.5">
            Certifications
          </h2>
          <ul className="list-disc ml-4 space-y-1 text-[11px]">
            {certs.map((c, i) => (
              <li key={c.id || i}>
                <span className="font-semibold">{c.name}</span>
                {[c.issuer, c.year, c.details].filter(Boolean).length > 0 &&
                  ` — ${[c.issuer, c.year, c.details].filter(Boolean).join(' · ')}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {achs.length > 0 && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-violet-700 border-b border-violet-100 pb-1 mb-1.5">
            Achievements & Activities
          </h2>
          <ul className="list-disc ml-4 space-y-1 text-[11px]">
            {achs.map((a, i) => (
              <li key={a.id || i}>
                <span className="font-semibold">{a.name}</span>
                {[a.issuer, a.year, a.details].filter(Boolean).length > 0 &&
                  ` — ${[a.issuer, a.year, a.details].filter(Boolean).join(' · ')}`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
