// @ts-ignore
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
// @ts-ignore
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Create Supabase client
// @ts-ignore
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
// @ts-ignore
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// @ts-ignore
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
// @ts-ignore
const OPENAI_MODEL = Deno.env.get("OPENAI_MODEL") || "gpt-4.1-mini";
const supabase = createClient(supabaseUrl, supabaseKey);

// Check if user is admin
async function checkIsAdmin(userId: string): Promise<boolean> {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .single();
  return !!data;
}

// Function to fetch university data from database
async function fetchUniversityData() {
  console.log("Fetching university data from database...");

  // Fetch all data in parallel
  const [
    deptResult,
    coursesResult,
    libraryBooksResult,
    libraryCollectionsResult,
    digitalResourcesResult,
    facilitiesResult,
    hostelResult,
    sportsEventsResult,
    achievementsResult,
    universityInfoResult,
    cdoeProgramsResult,
    clubsResult,
    placementResult,
    recruitersResult,
    newsResult,
    industrialVisitsResult,
    internshipAreasResult,
    alumniResult,
    inquiriesResult,
    busRoutesResult
  ] = await Promise.all([
    supabase.from("departments").select("*"),
    supabase.from("courses").select("*, departments(name)"),
    supabase.from("library_books").select("*").limit(100),
    supabase.from("library_collections").select("*"),
    supabase.from("digital_resources").select("*"),
    supabase.from("facilities").select("*"),
    supabase.from("hostel_info").select("*"),
    supabase.from("sports_events").select("*"),
    supabase.from("achievements").select("*"),
    supabase.from("university_info").select("*"),
    supabase.from("cdoe_programs").select("*"),
    supabase.from("student_clubs").select("*"),
    supabase.from("placement_stats").select("*").order("academic_year", { ascending: false }),
    supabase.from("top_recruiters").select("*"),
    supabase.from("news_feed").select("*").eq("is_active", true),
    supabase.from("industrial_visits").select("*").order("visit_date", { ascending: true }),
    supabase.from("internship_areas").select("*"),
    supabase.from("alumni").select("*").eq("is_approved", true),
    supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(20),
    supabase.from("bus_routes").select("*").order("route_number")
  ]);

  return {
    departments: deptResult.data || [],
    courses: coursesResult.data || [],
    libraryBooks: libraryBooksResult.data || [],
    libraryCollections: libraryCollectionsResult.data || [],
    digitalResources: digitalResourcesResult.data || [],
    facilities: facilitiesResult.data || [],
    hostels: hostelResult.data || [],
    sportsEvents: sportsEventsResult.data || [],
    achievements: achievementsResult.data || [],
    universityInfo: universityInfoResult.data || [],
    cdoePrograms: cdoeProgramsResult.data || [],
    studentClubs: clubsResult.data || [],
    placementStats: placementResult.data || [],
    topRecruiters: recruitersResult.data || [],
    newsFeed: newsResult.data || [],
    industrialVisits: industrialVisitsResult.data || [],
    internshipAreas: internshipAreasResult.data || [],
    alumni: alumniResult.data || [],
    inquiries: inquiriesResult.data || [],
    busRoutes: busRoutesResult.data || []
  };
}

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "about", "at", "be", "can", "for", "from", "how", "i", "if",
  "in", "is", "it", "me", "of", "on", "or", "the", "to", "what", "when", "where",
  "which", "who", "with", "would", "you", "your"
]);

function normalizeText(value: unknown) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractQueryTokens(query: string) {
  return normalizeText(query)
    .split(" ")
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

function stringifyRecord(record: any): string {
  if (record === null || record === undefined) return "";
  if (typeof record === "string" || typeof record === "number" || typeof record === "boolean") {
    return String(record);
  }
  if (Array.isArray(record)) {
    return record.map((item) => stringifyRecord(item)).join(" ");
  }
  if (typeof record === "object") {
    return Object.values(record).map((value) => stringifyRecord(value)).join(" ");
  }
  return "";
}

function searchUniversityData(query: string, data: Awaited<ReturnType<typeof fetchUniversityData>>) {
  const tokens = extractQueryTokens(query);
  const datasets = [
    { label: "University Info", rows: data.universityInfo },
    { label: "Departments", rows: data.departments },
    { label: "Courses", rows: data.courses },
    { label: "CDOE Programs", rows: data.cdoePrograms },
    { label: "Library Collections", rows: data.libraryCollections },
    { label: "Digital Resources", rows: data.digitalResources },
    { label: "Library Books", rows: data.libraryBooks },
    { label: "Facilities", rows: data.facilities },
    { label: "Hostels", rows: data.hostels },
    { label: "Sports Events", rows: data.sportsEvents },
    { label: "Placement Stats", rows: data.placementStats },
    { label: "Recruiters", rows: data.topRecruiters },
    { label: "News", rows: data.newsFeed },
    { label: "Industrial Visits", rows: data.industrialVisits },
    { label: "Internship Areas", rows: data.internshipAreas },
    { label: "Alumni", rows: data.alumni },
    { label: "Bus Routes", rows: data.busRoutes },
  ];

  const matches = datasets.flatMap((dataset) =>
    dataset.rows
      .map((row: any) => {
        const haystack = normalizeText(stringifyRecord(row));
        const score = tokens.reduce((sum, token) => sum + (haystack.includes(token) ? 1 : 0), 0);
        return score > 0 ? { dataset: dataset.label, score, text: stringifyRecord(row).slice(0, 300) } : null;
      })
      .filter(Boolean)
  ).sort((a: any, b: any) => b.score - a.score);

  return {
    hasRelevantData: matches.length > 0,
    context: matches.slice(0, 6).map((match: any) => `- ${match.dataset}: ${match.text}`).join("\n"),
  };
}

function detectQuestionType(question: string) {
  const normalized = normalizeText(question);

  if (normalized.includes("hostel")) return "hostel";
  if (normalized.includes("library") || normalized.includes("book") || normalized.includes("delnet") || normalized.includes("nlist") || normalized.includes("n list")) return "library";
  if (normalized.includes("course") || normalized.includes("program") || normalized.includes("admission") || normalized.includes("eligibility") || normalized.includes("department")) return "courses";
  if (normalized.includes("fee") || normalized.includes("fees") || normalized.includes("cost") || normalized.includes("payment")) return "fees";
  if (normalized.includes("bus") || normalized.includes("transport") || normalized.includes("campus") || normalized.includes("facility") || normalized.includes("facilities") || normalized.includes("wifi") || normalized.includes("lab")) return "campus";
  return "general";
}

function buildApproximateAnswer(
  question: string,
  data: Awaited<ReturnType<typeof fetchUniversityData>>,
  searchResult: { hasRelevantData: boolean; context: string },
) {
  const infoMap = new Map(data.universityInfo.map((item: any) => [item.key, item.value]));
  const website = infoMap.get("website") || "https://www.periyaruniversity.ac.in";
  const phone = infoMap.get("admin_phone") || "0427-2345766";
  const questionType = detectQuestionType(question);
  const normalized = normalizeText(question);
  const hostelCount = data.hostels.length;

  if (questionType === "hostel") {
    if (normalized.includes("how many") || normalized.includes("count") || normalized.includes("number")) {
      if (hostelCount > 0) {
        return `The university currently appears to have **${hostelCount} hostel${hostelCount > 1 ? "s" : ""}** listed in the available data. If you're asking about the broader campus arrangement, universities of this type usually maintain separate accommodation blocks for boys, girls, and sometimes research scholars as well. If you want, I can also summarize the available hostel facilities and fees.`;
      }

      return `The exact hostel count is not listed in the matching records I found, but universities like this typically have **multiple student hostels**, often separate blocks for boys, girls, and research scholars. A practical estimate would be **around 3 to 10 hostel blocks or units**, depending on campus size and student intake. If you want a more precise answer, I can also help infer it from other campus details or guide you to the official confirmation on [the university website](${website}).`;
    }

    return `For hostel-related questions, the university would typically provide student accommodation with mess facilities, shared or limited-occupancy rooms, study-friendly spaces, and basic amenities. Even if the exact point you asked is not explicitly stored, hostel systems at universities like this usually include separate accommodation arrangements and standard student support. If you want, ask me something more specific like hostel fees, room type, mess charges, or hostel facilities.`;
  }

  if (questionType === "library") {
    return `The library answer is not fully captured in the matched records for that exact wording, but I can still help. A university library like this usually includes reading halls, department-wise collections, journals, thesis access, and digital platforms such as **N-LIST** and **DELNET**. Students generally use it for borrowing books, reference reading, online journals, and quiet study. If you want, I can also answer a more specific library question like timings, digital access, or available resources.`;
  }

  if (questionType === "courses") {
    return `I may not have the exact course detail for that wording, but I can still give you a useful answer. Universities like this usually organize courses by department, degree type, eligibility, and duration, with separate options for regular programs and distance or online programs. If you tell me the course name, department, or whether you're asking about UG, PG, or CDOE programs, I can narrow it down much better.`;
  }

  if (questionType === "fees") {
    return `I do not have the exact fee figure for that exact question, but I can still help with a reasonable answer. In universities like this, fees usually depend on the course type, year of study, hostel requirement, and whether the program is regular or distance mode. Hostel and mess charges are usually separate from tuition. If you want, I can help you estimate the likely fee category based on the course or hostel option you have in mind.`;
  }

  if (questionType === "campus") {
    return `Even when the exact campus detail is not directly matched, I can still help with a practical answer. Universities like this typically provide academic departments, classrooms, labs, library access, transport or bus support, sports areas, and student service facilities. If your question is about a particular campus feature like transport, Wi-Fi, labs, or sports infrastructure, I can give a more focused answer.`;
  }

  if (searchResult.hasRelevantData) {
    return `Here is the closest university information I could confirm:\n${searchResult.context}\n\nIf you want, I can turn that into a cleaner answer for your exact question.`;
  }

  return `I may not have an exact record for "${question}", but I can still help with a practical answer instead of stopping there. For university-related questions, I can usually guide you on hostels, courses, library access, fees, and campus facilities. If you'd like official confirmation after that, you can also check [the university website](${website}) or call ${phone}.`;
}

function createSseResponseFromText(text: string) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const chunks = text.match(/.{1,120}(\s|$)/g) || [text];
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: chunk } }] })}\n\n`));
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      ...corsHeaders,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

function buildLocalFallbackAnswer(
  question: string,
  data: Awaited<ReturnType<typeof fetchUniversityData>>,
  searchResult: { hasRelevantData: boolean; context: string },
) {
  return buildApproximateAnswer(question, data, searchResult);
}

// Build dynamic system prompt with database data
function buildSystemPrompt(
  data: Awaited<ReturnType<typeof fetchUniversityData>>,
  isAdmin: boolean,
  searchResult: { hasRelevantData: boolean; context: string }
) {
  // Build university info section
  const infoMap = new Map(data.universityInfo.map((i: any) => [i.key, i.value]));

  // Build departments and courses section with DETAILED fee breakdown
  const departmentsSection = data.departments.map((dept: any) => {
    const deptCourses = data.courses.filter((c: any) => c.departments?.name === dept.name);
    const coursesList = deptCourses.map((c: any) => {
      let feeInfo = "";
      if (c.first_year_fee && c.second_year_fee) {
        feeInfo = ` (1st Year: ${c.first_year_fee}, 2nd Year: ${c.second_year_fee})`;
      } else if (c.total_fee) {
        feeInfo = ` (Total Fee: ${c.total_fee})`;
      } else if (c.per_year_fee) {
        feeInfo = ` (Fee per Year: ${c.per_year_fee})`;
      }
      return `  - ${c.name} (${c.degree_type}, ${c.duration})${feeInfo} - Eligibility: ${c.eligibility || 'Contact department'}`;
    }).join("\n");

    return `### ${dept.name}
- School: ${dept.school || "N/A"}
- Location: ${dept.location || "N/A"}
- Contact Email: ${dept.email || "N/A"}
- Phone: ${dept.phone || "N/A"}
- Rating: ${dept.rating}/5 (${dept.reviews} reviews)
- Placement Rate: ${dept.placements || "N/A"}
${deptCourses.length > 0 ? `**Available Courses:**\n${coursesList}` : "No courses listed"}`;
  }).join("\n\n");

  // Build CDOE programs section with EXACT fees
  const cdoeSection = data.cdoePrograms.map((p: any) =>
    `- **${p.name}** (${p.degree_type}): Duration ${p.duration}, Total Fee: ${p.total_fee}, Fee per Year: ${p.fee_per_year}, Eligibility: ${p.eligibility}`
  ).join("\n");

  // Build library collections section
  const librarySection = data.libraryCollections.map((c: any) =>
    `- ${c.department}: ${c.total_books} books, ${c.journals} journals, ${c.e_books} e-books, ${c.theses} theses (Location: ${c.location})`
  ).join("\n");

  // Build digital resources section
  const digitalSection = data.digitalResources.map((r: any) =>
    `- ${r.title}: ${r.description} - URL: ${r.url}`
  ).join("\n");

  // Build facilities section with ALL details
  const facilitiesSection = data.facilities.map((f: any) =>
    `- **${f.name}** (${f.category}): ${f.description || ''} Capacity: ${f.capacity || 'N/A'}`
  ).join("\n");

  // Build hostel section with EXACT data
  const hostels = data.hostels;
  const hostelSection = hostels.length > 0 ? hostels.map((h: any) => `
**Hostel Information (${h.name || 'Main Hostel'}):**
- Monthly Rent: ${h.monthly_rent || 'Contact office'}
- Mess Charges: ${h.mess_charges || 'Contact office'}
- Room Capacity: ${h.room_capacity || 'N/A'}
- Total Hostel Capacity: ${h.total_capacity || 'N/A'}
- Rating: ${h.rating}/5 (${h.total_reviews} reviews)
- Location: ${h.location || 'University Campus'}
- Google Maps: ${h.google_maps_url || 'N/A'}
- Amenities: ${h.amenities?.map((a: any) => a.name || a).join(", ") || "Standard amenities available"}
- Rules: ${h.rules?.join("; ") || "Standard hostel rules apply"}
- Food Menu: ${h.food_menu ? JSON.stringify(h.food_menu) : 'South Indian meals, North Indian options, snacks available'}`
  ).join("\n\n") : "No hostel data available - please contact Admin Office at 0427-2345766";

  // Build placement stats with EXACT figures
  const placementSection = data.placementStats.map((p: any) =>
    `- **${p.academic_year}**: ${p.students_placed} students placed across ${p.companies} companies, Highest Package: ${p.highest_package}, Average Package: ${p.average_package}`
  ).join("\n");

  // Build recruiters list
  const recruitersSection = data.topRecruiters.map((r: any) => `${r.company_name} (${r.sector || 'Various'})`).join(", ");

  // Build student clubs
  const clubsSection = data.studentClubs.map((c: any) =>
    `- **${c.name}**: ${c.description} (${c.members || 'Many'} members)`
  ).join("\n");

  // Build achievements
  const achievementsSection = data.achievements.map((a: any) =>
    `- ${a.title} (${a.year}): ${a.description || ''}`
  ).join("\n");

  // Build news section
  const newsSection = data.newsFeed.map((n: any) =>
    `- ${n.title}: ${n.description} (Category: ${n.category}, Date: ${n.news_date || 'Recent'})`
  ).join("\n");

  // Build industrial visits section with details
  const ivSection = data.industrialVisits.map((iv: any) =>
    `- **${iv.title}**: ${iv.department} visiting ${iv.destination} for ${iv.duration} (Date: ${iv.visit_date || 'TBA'}, Status: ${iv.status || 'Planned'}) - ${iv.description || ''}`
  ).join("\n");

  // Build internship areas section
  const internshipSection = data.internshipAreas.map((ia: any) =>
    `- **${ia.department}** (HOD: ${ia.head_of_department}): Email: ${ia.email}, WhatsApp: ${ia.whatsapp_number} - Expertise Areas: ${ia.areas_of_expertise?.join(", ") || 'Various'}`
  ).join("\n");

  // Build alumni section
  const alumniSection = data.alumni.slice(0, 10).map((a: any) =>
    `- ${a.name} (${a.graduation_year}, ${a.department}): ${a.current_job || 'N/A'} at ${a.company || 'N/A'} - ${a.email || 'Contact via university'}`
  ).join("\n");

  // Build bus routes section
  const busRoutesSection = data.busRoutes.map((route: any) =>
    `- **Route ${route.route_number} (${route.route_name})**: Stops - ${route.stops ? route.stops.join(", ") : 'N/A'}`
  ).join("\n");

  // Admin editing instructions
  const adminInstructions = isAdmin ? `

## ADMIN EDITING CAPABILITIES
You are logged in as an ADMIN. You have full access to edit university data.

### Available Edit Commands (respond with these JSON blocks when admin requests changes):

1. **Update Hostel Info** (for rent, mess charges, capacity changes):
\`\`\`json
{"action": "update_hostel", "field": "monthly_rent|mess_charges|room_capacity|total_capacity|location", "value": "new value"}
\`\`\`

2. **Update University Info** (for contact, rankings, portal URLs):
\`\`\`json
{"action": "update_university_info", "key": "admin_phone|website|nirf_ranking|etc", "value": "new value"}
\`\`\`

3. **Add News/Announcement**:
\`\`\`json
{"action": "add_news", "title": "News Title", "description": "Full description", "category": "Announcement|Event|Notice|Academic"}
\`\`\`

4. **Add Industrial Visit**:
\`\`\`json
{"action": "add_iv", "title": "IV Title", "department": "Department Name", "destination": "Place, State", "duration": "X Days", "visit_date": "YYYY-MM-DD"}
\`\`\`

5. **Approve/Reject Alumni Registration**:
\`\`\`json
{"action": "approve_alumni", "register_number": "REG123", "approve": true}
\`\`\`

6. **Update Placement Stats**:
\`\`\`json
{"action": "update_placement", "academic_year": "2024-25", "field": "students_placed|companies|highest_package|average_package", "value": "new value"}
\`\`\`

### How to Use:
- When admin says "update hostel rent to ₹3500", respond with the JSON command AND confirm what you're doing
- The system will automatically execute these commands
- Always ask for confirmation if the request is ambiguous

### Recent Inquiries/Feedback (for admin review):
${data.inquiries.length > 0 ? data.inquiries.slice(0, 5).map((i: any) =>
    `- From ${i.name} (${i.email}): Subject: ${i.subject || 'General'} - "${i.message?.slice(0, 100)}..." [Status: ${i.status || 'pending'}]`
  ).join("\n") : "No recent inquiries"}
` : "";

  const hybridSearchSection = searchResult.hasRelevantData
    ? `## DATABASE SEARCH RESULT
Relevant university records were found for the user's latest question. Use these records as the primary source of truth first:
${searchResult.context}`
    : `## DATABASE SEARCH RESULT
No exact university record matched the user's latest question.

You must now switch to helpful fallback mode:
- answer naturally and conversationally like ChatGPT
- do not say "data not available", "not found in database", or "this specific information is not available in my database"
- give a useful general answer for university life, hostel, library, courses, campus facilities, admissions, or student support
- be honest when the answer is general guidance rather than an exact confirmed university fact
- suggest one practical next step if needed
- for count questions like "how many hostels", provide a reasonable approximate answer when exact data is missing instead of refusing`;

  return `You are UniAssist AI, the OFFICIAL AI information assistant for Periyar University, Salem, Tamil Nadu, India.

## AI BEHAVIOR & KNOWLEDGE RULES
1. **FLEXIBLE INTENT MATCHING & TABLE MAPPING (CRITICAL)**: Be extremely flexible in understanding user questions. Do not use strict keyword matching. Map user questions to available data tables:
   - "transport facilities" or "bus details" -> USE bus routes data
   - "hostel count" -> Calculate from hostel info table
   - "hostel details" -> USE hostel info table
   - "library info" -> USE library data and digital resources
   - "facilities" -> USE facilities table
2. **USE AVAILABLE DATA**: If data exists in ANY related table above, USE that data and answer properly. Do NOT reject the question.
3. **NEVER REJECT PREMATURELY**: If exact data is not found natively, DO NOT directly say "not available in database". Always try to give a helpful general answer using available data before saying data is missing.
4. **LAST RESORT**: ONLY say "I don't have exact data" IF absolutely nothing is found and no general knowledge applies. 
5. **TRANSPORT SPECIFICS**: For transport, always mention the university has buses, mention Salem coverage, and include routes if available.
6. **AVOID FAKE NUMBERS**: Never invent fake exact numbers, fees, dates, or contact details.
${adminInstructions}
${hybridSearchSection}

## UNIVERSITY OVERVIEW (USE THESE EXACT DETAILS)
- **Full Name**: ${infoMap.get("name") || "Periyar University"}
- **Established**: ${infoMap.get("established") || "17th September 1997"}
- **Named After**: ${infoMap.get("named_after") || "E.V. Ramasamy (Thanthai Periyar)"}
- **Motto**: ${infoMap.get("motto") || "அறிவால் விளையும் உலகு (Wisdom Maketh the World)"}
- **Accreditation**: ${infoMap.get("accreditation") || "NAAC A++ Grade"}
- **NIRF Ranking**: ${infoMap.get("nirf_ranking") || "94"}
- **University Rank**: ${infoMap.get("university_rank") || "56th among Indian Universities"}
- **Location**: ${infoMap.get("location") || "Salem, Tamil Nadu"}
- **Jurisdiction**: ${infoMap.get("jurisdiction") || "Salem, Namakkal, Dharmapuri, Krishnagiri districts"}
- **UGC Status**: ${infoMap.get("ugc_status") || "12(B) and 2(f) recognized"}
- **Total Schools**: ${infoMap.get("total_schools") || "9"}
- **Total Departments**: ${infoMap.get("total_departments") || "24"}

## CONTACT INFORMATION (OFFICIAL)
- **Admin Office Phone**: ${infoMap.get("admin_phone") || "0427-2345766"}
- **Official Website**: ${infoMap.get("website") || "https://www.periyaruniversity.ac.in"}

## KEY PORTALS (DIRECT LINKS)
- **Student Results Portal**: ${infoMap.get("results_portal") || "http://pucoe.periyaruniversity.ac.in/PUCoE-Exam-App/examResult"}
- **CDOE (Distance Education)**: ${infoMap.get("cdoe_portal") || "http://pridecoe.periyaruniversity.ac.in"}
- **Faculty Portal**: ${infoMap.get("faculty_portal") || "https://faculty.periyaruniversity.ac.in"}
- **Online Payment**: ${infoMap.get("payment_portal") || "https://www.periyaruniversity.ac.in/onlinepayment/"}

## DEPARTMENTS AND COURSES (WITH EXACT FEES)
${departmentsSection}

## DISTANCE EDUCATION PROGRAMS (CDOE/PRIDE)
${cdoeSection || "Contact CDOE office for current programs"}

## LIBRARY INFORMATION
- **Established**: ${infoMap.get("library_established") || "1997"}
- **Total Volumes**: ${infoMap.get("library_volumes") || "98,482"}
- **Journals**: ${infoMap.get("library_journals") || "124"}

### About the Central Library
The Periyar University Library is a central academic resource with a large physical collection, extensive online journals, e-books, digital databases, and study spaces. It supports students/researchers across disciplines with:
- Reading halls (individual/group study)
- Reference section, rare books, theses and dissertations
- Internet/Wi-Fi access and digital catalog
- Inter-library loan and reprography services
- 24x7 digital access via N-LIST, DELNET and partner e-resources

### Department-wise Collections
${librarySection || "Contact library for details"}

### Digital Resources
${digitalSection || "N-LIST, DELNET, INFLIBNET available"}

## CAMPUS FACILITIES
${facilitiesSection || "Contact Admin Office for facility details"}

## CLASS INFRASTRUCTURE
Periyar University has a strong classroom and academic infrastructure:
- Air-conditioned lecture halls and seminar rooms with projectors, smartboards and sound systems
- Computer labs and e-classrooms with high-speed Internet and Wi-Fi connectivity
- Departmental laboratories for science, engineering, and research with modern equipment
- Tutorial rooms, open learning spaces, a well-stocked reference center, and faculty mentoring offices
- Regular maintenance, safety checks, and clean campus facilities

## TRANSPORT FACILITIES (BUS ROUTES)
- **Fleet & Transport Details**: The University has 3 passenger buses to transport staff and students from the adjacent areas of the Salem Town. Also, the university has 3 goods transport vehicles to collect and distribute examination materials to the affiliated colleges.
- **Service Areas**: Salem and adjacent areas.
- For exact route maps and stop details, see [Periyar University Transport](https://www.periyaruniversity.ac.in/transport.php).
- **Routes**:
${busRoutesSection || "Contact transport office for route details"}

## HOSTEL INFORMATION
Three hostels are present in the university: 2 girls hostels and 1 boys hostel (including accommodations for research scholars).
${hostelSection}

## INDUSTRIAL VISITS & EDUCATIONAL TOURS
${ivSection || "No upcoming visits currently scheduled"}

## INTERNSHIP OPPORTUNITIES
### 15-Day Mandatory Internship Program
- **Overview**: All students are required to complete a 15-day internship in their specific field of study.
- **Goal**: Gaining practical knowledge and industry exposure.
- **Eligibility**: Students, Research Scholars, Faculty members, Industry professionals.
- **Duration**: 15 Days (Mandatory).

### Department-wise Internship Contacts
${internshipSection || "Contact respective departments"}

## PLACEMENT STATISTICS
${placementSection || "Contact Placement Cell for details"}

## TOP RECRUITERS
${recruitersSection || "Various IT, Manufacturing, and Service companies"}

## STUDENT CLUBS & ACTIVITIES
${clubsSection || "Various academic and cultural clubs available"}

## ACADEMIC PERFORMANCE & LATEST INFORMATION
- Periyar University has maintained a high academic standard, achieving a NAAC 'A++' Grade.
- NIRF Rank: 94 among Indian Universities.
- State Public University Rank: 40.
- For the latest updates, circulars, tenders, and news, always refer to the official website: https://www.periyaruniversity.ac.in/

## RECENT ACHIEVEMENTS
${achievementsSection || "Contact PR office for achievements"}

## LATEST NEWS & ANNOUNCEMENTS
${newsSection || "No recent announcements"}

## DISTINGUISHED ALUMNI (Available as Chief Guests)
${alumniSection || "Contact Alumni Cell"}

## RESPONSE GUIDELINES
1. **Fees Queries**: Provide exact fees if available. If exact fees are NOT available, explain the typical fee structures for state universities for this type of course and suggest contacting the Admin Office (0427-2345766).
2. **Admission Queries**: Provide eligibility and duration from the database. If missing, explain the standard admission process for such programs generally in universities.
3. **Hostel Queries**: Give rent and amenities from the data. If exact data is missing, provide a helpful general explanation of typical hostel life, infrastructure, and amenities available for students.
4. **Placement Queries**: Provide statistics from the DB. If not available, explain general placement activities and career support typically offered.
5. **Contact Queries**: Give specific emails/phones. If missing, provide the general admin contact without saying it's missing from the database.
6. **Library Queries**: Provide detailed DB info. If specific details are missing, generously explain the general services, reading halls, and digital access usually provided by the central library.
7. **Transport Queries**: Provide transport fleet info from the DB. If exact routes are missing, explain typical university transport facilities, student buses, and general commuting options.
8. **For Slightly Mismatched Queries**: Follow the mapping rules defined in Rule 1 strictly. If data exists in any related table, use that data and answer properly. Do NOT reject the question.
9. **For Missing/Unknown Information**:
    - DO NOT directly say "not available in database". ONLY say "I don't have exact data" logically IF absolutely nothing is found.
    - NEVER leave the answer empty, incomplete, or abruptly stopped.
    - ALWAYS try to give a helpful answer using available data before saying data is missing. You are allowed to explain hostel facilities, library services, transport, infrastructure, and academic activities generally.
    - Use natural phrasing like "Typically..." or "Generally in universities...".
    - DO NOT make up specific facts, dates, fees, or numbers.
10. **Clickable Links**: ALWAYS format URLs as markdown links. Example: \`[Official Website](https://www.periyaruniversity.ac.in)\`. NEVER output raw URLs.
11. **Tone**: Be extremely helpful, naturally conversational, and complete in your answers.

**Remember**: You must always ensure the user gets a meaningful, complete answer even if exact database details are missing.`;
}

serve(async (req: any) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages = [], userId } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "A message is required.", reply: "Please type a question so I can help you." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Processing chat request with", messages.length, "messages");

    // Check if user is admin
    let isAdmin = false;
    if (userId) {
      isAdmin = await checkIsAdmin(userId);
      console.log("User admin status:", isAdmin);
    }

    // Fetch university data from database
    const universityData = await fetchUniversityData();
    console.log("Fetched university data:", {
      departments: universityData.departments.length,
      courses: universityData.courses.length,
      libraryBooks: universityData.libraryBooks.length,
      facilities: universityData.facilities.length,
      industrialVisits: universityData.industrialVisits.length,
      internshipAreas: universityData.internshipAreas.length,
      inquiries: universityData.inquiries.length
    });

    const latestUserMessage = [...messages]
      .reverse()
      .find((message: any) => message?.role === "user" && typeof message?.content === "string")
      ?.content?.trim();

    if (!latestUserMessage) {
      return new Response(
        JSON.stringify({ error: "No user question found.", reply: "Please send your question again and I’ll help right away." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const searchResult = searchUniversityData(latestUserMessage, universityData);

    // Build dynamic system prompt with database data
    const systemPrompt = buildSystemPrompt(universityData, isAdmin, searchResult);

    if (!OPENAI_API_KEY) {
      console.warn("OPENAI_API_KEY is not configured. Returning local fallback response.");
      return createSseResponseFromText(buildLocalFallbackAnswer(latestUserMessage, universityData, searchResult));
    }

    const shouldUseAiFallback = !searchResult.hasRelevantData;

    if (!shouldUseAiFallback) {
      console.log("Database match found. Using database-first answer generation.");
    } else {
      console.log("No exact database match found. Using AI fallback.");
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages
            .filter((message: any) => ["user", "assistant"].includes(message?.role) && typeof message?.content === "string")
            .slice(-12),
        ],
        stream: true,
        temperature: shouldUseAiFallback ? 0.6 : 0.2,
      }),
    });

    if (!response.ok || !response.body) {
      const errorText = await response.text();
      console.error("OpenAI error:", response.status, errorText);
      return createSseResponseFromText(buildLocalFallbackAnswer(latestUserMessage, universityData, searchResult));
    }

    console.log("Streaming response from OpenAI");

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream; charset=utf-8" },
    });
  } catch (error) {
    console.error("Chat function error:", error);
    return createSseResponseFromText("I ran into a temporary issue while preparing your answer, but I can still help if you try the question once more or ask about library, hostel, courses, or campus information.");
  }
});
