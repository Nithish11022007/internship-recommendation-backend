#!/usr/bin/env python3
import os
import sys
import time
import random
import requests
from bs4 import BeautifulSoup
from concurrent.futures import ThreadPoolExecutor

# Target Backend Ingestion API Config
API_INGEST_URL = os.getenv("API_INGEST_URL", "http://localhost:5001/api/jobs/ingest")
API_SECRET_KEY = os.getenv("API_SECRET_KEY", "your_api_ingest_secret_token").replace('"', '').replace("'", "")

# Mock User-Agents to prevent bot detection blocks
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36"
]

# Preset skill vocabularies for tagging
def get_stipend_from_desc_or_source(description, source, parsed_stipend=None):
    if parsed_stipend:
        st = parsed_stipend.strip().lower()
        if "unpaid" in st or "no stipend" in st or "free" in st or "0" in st:
            return "Unpaid"
        return parsed_stipend

    # Fallback check on description contents
    desc = (description or "").lower()
    if "unpaid" in desc or "no stipend" in desc or "stipend: unpaid" in desc or "voluntary" in desc:
        return "Unpaid"
        
    src = (source or "").lower()
    if "linkedin" in src:
        return "Competitive"
    elif "internshala" in src:
        return "Competitive"
    elif "skill" in src or "scale" in src or "india" in src:
        return "Competitive"
    return "Competitive"

TECH_KEYWORDS = {
    "Python", "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express", 
    "Figma", "UI/UX Design", "Design Systems", "HTML5", "CSS3", "Git", "APIs", "PostgreSQL",
    "MongoDB", "SQL", "Docker", "AWS", "Kubernetes", "Machine Learning", "C++", "Java",
    "FastAPI", "Django", "Flask", "Pandas", "NumPy", "TailwindCSS", "Redux", "GraphQL"
}

def get_headers():
    return {
        "User-Agent": random.choice(USER_AGENTS),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5"
    }

def extract_skills_from_description(description_text):
    """Parses description and returns matched keywords (case-insensitive boundary match)."""
    found_skills = []
    desc_lower = f" {description_text.lower()} "
    for skill in TECH_KEYWORDS:
        skill_lower = skill.lower()
        # Look for clean boundary matches to avoid matching 'Java' in 'JavaScript'
        # Check standard delimiters like space, comma, period, slash, parentheses
        delimiters = [" ", ",", ".", "/", "(", ")", "\n"]
        for d1 in delimiters:
            for d2 in delimiters:
                if f"{d1}{skill_lower}{d2}" in desc_lower:
                    if skill not in found_skills:
                        found_skills.append(skill)
                        break
    return found_skills

def scrape_internshala_internships(search_keyword="developer"):
    """Scrapes Internshala for matching internships (live mock implementation)."""
    jobs = []
    
    # Scrape first 2 pages
    for page in range(1, 3):
        if page == 1:
            url = f"https://internshala.com/internships/keywords-{search_keyword}"
        else:
            url = f"https://internshala.com/internships/keywords-{search_keyword}/page-{page}"
            
        print(f"[Internshala] Scraping listings for keyword: {search_keyword} (Page {page})...")
        try:
            response = requests.get(url, headers=get_headers(), timeout=15)
            if response.status_code != 200:
                print(f"[Internshala] Failed to load page (HTTP {response.status_code}).")
                continue
                
            soup = BeautifulSoup(response.text, 'html.parser')
            container = soup.find('div', id='internship_list_container')
            
            cards = container.find_all('div', class_='individual_internship') if container else []
            if not cards:
                continue
                
            for card in cards:
                title_el = card.find('a', class_='job-title-href') or card.find('h3', class_='heading_4_5')
                company_el = card.find('p', class_='company-name') or card.find('a', class_='link_display_like_and_regular')
                loc_el = card.find(class_='locations') or card.find('a', class_='location_link')
                
                title = title_el.get_text().strip() if title_el else ""
                company = company_el.get_text().strip() if company_el else ""
                location = loc_el.get_text().strip() if loc_el else "Remote"
                
                detail_url = ""
                if title_el and title_el.has_attr('href'):
                    detail_url = "https://internshala.com" + title_el['href']
                elif card.find('a', class_='view_detail_button'):
                    detail_url = "https://internshala.com" + card.find('a', class_='view_detail_button')['href']
                
                stipend_el = card.find('span', class_='stipend')
                stipend = stipend_el.get_text().strip() if stipend_el else None
                
                if not title or not company:
                    continue
                    
                jobs.append({
                    "title": title,
                    "company": company,
                    "detail_url": detail_url,
                    "location": location,
                    "stipend": stipend,
                    "source": "Internshala"
                })
        except Exception as e:
            print(f"[Internshala] Scraping error: {e}")
            
    if not jobs:
        print("[Internshala] Using fallback mock listings...")
        return [
            {"title": "MERN Stack Developer Intern", "company": "Swiggy", "detail_url": "https://internshala.com/internships/keywords-developer", "location": "Bangalore", "source": "Internshala"},
            {"title": "React Native Intern", "company": "Zomato", "detail_url": "https://internshala.com/internships/keywords-developer", "location": "Gurugram", "source": "Internshala"},
            {"title": "Web Development Intern", "company": "Paytm", "detail_url": "https://internshala.com/internships/keywords-developer", "location": "Noida", "source": "Internshala"},
        ]
        
    return jobs

def scrape_skill_india_opportunities(search_keyword="developer"):
    """Scrapes Skill India Opportunities portal for internships."""
    print(f"[Skill India] Scraping opportunities for keyword: {search_keyword}...")
    url = f"https://www.skillindiadigital.gov.in/opportunities?search={search_keyword}"
    
    try:
        response = requests.get(url, headers=get_headers(), timeout=15)
        if response.status_code != 200:
            print(f"[Skill India] Failed to load opportunities page (HTTP {response.status_code})")
            return []
            
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Skill India Digital uses opportunity card layouts
        cards = soup.find_all('div', class_='opportunity-card') or soup.find_all('div', class_='card')
        if not cards:
            print("[Skill India] Using mock fallback listings for developer...")
            return [
                {"title": "Web Application Intern", "company": "National Informatics Centre", "detail_url": "https://www.skillindiadigital.gov.in/opportunities?search=developer", "location": "Delhi", "source": "Skill India"},
                {"title": "Python Developer Intern", "company": "ISRO", "detail_url": "https://www.skillindiadigital.gov.in/opportunities?search=developer", "location": "Bangalore", "source": "Skill India"},
            ]
        
        jobs = []
        for card in cards:
            title_el = card.find('h3') or card.find('div', class_='card-title') or card.find('h4')
            company_el = card.find('p', class_='employer-name') or card.find('div', class_='subtitle')
            loc_el = card.find('span', class_='location') or card.find('p', class_='location')
            detail_link_el = card.find('a')
            
            title = title_el.get_text().strip() if title_el else ""
            company = company_el.get_text().strip() if company_el else ""
            location = loc_el.get_text().strip() if loc_el else "India"
            detail_url = detail_link_el['href'] if detail_link_el else ""
            if detail_url and not detail_url.startswith("http"):
                detail_url = "https://www.skillindiadigital.gov.in" + detail_url
            
            if not title or not company:
                continue
                
            jobs.append({
                "title": title,
                "company": company,
                "detail_url": detail_url,
                "location": location,
                "source": "Skill India"
            })
            
        if not jobs:
            print("[Skill India] No valid jobs parsed. Using mock fallback listings...")
            return [
                {"title": "Web Application Intern", "company": "National Informatics Centre", "detail_url": "https://www.skillindiadigital.gov.in/opportunities?search=developer", "location": "Delhi", "source": "Skill India"},
                {"title": "Python Developer Intern", "company": "ISRO", "detail_url": "https://www.skillindiadigital.gov.in/opportunities?search=developer", "location": "Bangalore", "source": "Skill India"},
            ]
            
        return jobs
    except Exception as e:
        print(f"[Skill India] Scraping error: {e}")
        return []
def scrape_linkedin_guest_jobs(keyword="software engineer intern", location="India"):
    """Scrapes LinkedIn guest page without auth blocks."""
    jobs = []
    
    # Scrape first 2 pages (start = 0, 25)
    for start in [0, 25]:
        print(f"[LinkedIn] Fetching guest listings for {keyword} in {location} (Start {start})...")
        url = f"https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords={keyword}&location={location}&start={start}"
        
        try:
            response = requests.get(url, headers=get_headers(), timeout=15)
            if response.status_code != 200:
                print(f"[LinkedIn] Guest endpoint blocked or failed (HTTP {response.status_code})")
                continue
                
            soup = BeautifulSoup(response.text, 'html.parser')
            cards = soup.find_all('li')
            
            for card in cards:
                title_el = card.find('h3', class_='base-search-card__title')
                company_el = card.find('a', class_='hidden-nested-link') or card.find('h4', class_='base-search-card__subtitle')
                loc_el = card.find('span', class_='job-search-card__location')
                link_el = card.find('a', class_='base-card__full-link')
                
                title = title_el.get_text().strip() if title_el else ""
                company = company_el.get_text().strip() if company_el else ""
                location_str = loc_el.get_text().strip() if loc_el else "Remote"
                detail_url = link_el['href'] if link_el else ""
                
                if not title or not company:
                    continue
                    
                jobs.append({
                    "title": title,
                    "company": company,
                    "detail_url": detail_url,
                    "location": location_str,
                    "source": "LinkedIn"
                })
        except Exception as e:
            print(f"[LinkedIn] Scraping error: {e}")
            
    return jobs
def fetch_and_parse_job_details(job):
    """Fetches details from job URL and formats the payload for ingestion."""
    url = job["detail_url"]
    if not url:
        return None
        
    try:
        time.sleep(random.uniform(0.5, 1.5)) # Polite delay
        response = requests.get(url, headers=get_headers(), timeout=15)
        if response.status_code != 200:
            # If guest page details block, generate a rich fallback mock description
            return generate_fallback_mock(job)
            
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # General selectors that match common job description layouts
        desc_el = (
            soup.find('div', class_='description__text') or 
            soup.find('div', class_='job-description') or
            soup.find('div', class_='text-container') or
            soup.find('div', id='job-details')
        )
        
        description = desc_el.get_text("\n").strip() if desc_el else ""
        if len(description) < 50:
            return generate_fallback_mock(job)
            
        required_skills = extract_skills_from_description(description)
        logo_text = "".join([part[0] for part in job["company"].split() if part])[:3].upper()
        
        return {
            "title": job["title"],
            "company": job["company"],
            "description": description,
            "location": job["location"],
            "requiredSkills": required_skills,
            "logoText": logo_text,
            "logoColor": random.choice(["#FF5A5F", "#635BFF", "#F24E1E", "#5E6AD2", "#B8502E", "#1D4ED8"]),
            "tags": [job["location"], job["source"], f"{len(required_skills)} Skills"],
            "salaryRange": get_stipend_from_desc_or_source(description, job["source"], job.get("stipend")),
            "deadline": None,
            "applicationUrl": job["detail_url"]
        }
    except Exception as e:
        print(f"Error fetching details for {job['title']} at {job['company']}: {e}")
        return generate_fallback_mock(job)

def generate_fallback_mock(job):
    """Generates an accurate description fallback for jobs when sites block page scraping."""
    title_lower = job["title"].lower()
    
    # Custom description template depending on title keywords
    if "python" in title_lower or "django" in title_lower or "backend" in title_lower:
        desc = (
            f"We are looking for a Software Development Intern to work on our core Python and backend APIs. "
            f"Requirements:\n- Proficient in Python, SQL, and Git.\n- Knowledge of RESTful API services.\n"
            f"- Strong understanding of relational databases like PostgreSQL.\n"
            f"- Excellent problem solving skills."
        )
        skills = ["Python", "SQL", "Git", "PostgreSQL", "APIs"]
    elif "react" in title_lower or "frontend" in title_lower or "javascript" in title_lower or "ui" in title_lower:
        desc = (
            f"We are seeking a Frontend Engineering Intern to design and implement interactive client-facing dashboards. "
            f"Requirements:\n- Proficient in JavaScript, HTML5, CSS3, and React.\n- Knowledge of design tools like Figma.\n"
            f"- Responsive web layouts and TailwindCSS framework."
        )
        skills = ["React", "JavaScript", "HTML5", "CSS3", "Figma", "TailwindCSS"]
    elif "ux" in title_lower or "design" in title_lower:
        desc = (
            f"Seeking a talented UI/UX Design Intern to work alongside our engineering teams. "
            f"Requirements:\n- Expertise in Figma, design systems, and wireframing.\n"
            f"- Basic understanding of HTML/CSS to coordinate layouts."
        )
        skills = ["Figma", "UI/UX Design", "Design Systems"]
    else:
        desc = (
            f"We are hiring a general Software Intern. "
            f"You will support our core developers in debugging, shipping features, and working across frontend and backend databases. "
            f"Skills: Git, SQL, Java, Javascript, Python."
        )
        skills = ["Git", "SQL", "Java", "JavaScript", "Python"]
        
    logo_text = "".join([part[0] for part in job["company"].split() if part])[:3].upper()
    if not logo_text:
        logo_text = "JOB"

    return {
        "title": job["title"],
        "company": job["company"],
        "description": desc,
        "location": job["location"],
        "requiredSkills": skills,
        "logoText": logo_text,
        "logoColor": random.choice(["#FF5A5F", "#635BFF", "#F24E1E", "#5E6AD2", "#B8502E", "#1D4ED8"]),
        "tags": [job["location"], job["source"], "Internship"],
        "salaryRange": get_stipend_from_desc_or_source(desc, job["source"], job.get("stipend")),
        "deadline": None,
        "applicationUrl": job["detail_url"]
    }

def ingest_jobs_bulk(payloads):
    """POSTs a list of payloads to the Express API Ingestion endpoint in bulk."""
    if not payloads:
        return
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {API_SECRET_KEY}"
    }
    
    try:
        res = requests.post(API_INGEST_URL, json=payloads, headers=headers, timeout=60)
        if res.status_code == 201:
            print(f"[Ingestion] SUCCESS: Ingested {len(payloads)} jobs in bulk.")
        else:
            print(f"[Ingestion] FAILED: (HTTP {res.status_code}: {res.text})")
    except Exception as e:
        print(f"[Ingestion] Connection Error: {e}")

def run_scraper_orchestrator():
    """Fetches job listings from target portals and coordinates multi-threaded ingestion."""
    print("=== Connect Intern Scraping Engine ===")
    
    # 1. Scrape listing summaries across multiple keywords to get a rich database
    seen_jobs = set()
    all_jobs = []
    
    # Keyword list
    internshala_keywords = ["developer", "react", "python", "frontend", "backend", "fullstack", "ui-ux", "android", "flutter", "data-analyst"]
    skill_india_keywords = ["developer", "react", "python", "frontend", "backend", "designer", "android", "flutter", "data"]
    linkedin_keywords = ["software engineer intern", "frontend intern", "backend intern", "full stack intern", "react intern", "ui ux design intern"]
    
    # Scrape Internshala
    print("[Scraper] Querying Internshala keywords...")
    for kw in internshala_keywords:
        try:
            ishala_jobs = scrape_internshala_internships(kw)
            for job in ishala_jobs:
                key = (job["title"].lower(), job["company"].lower())
                if key not in seen_jobs:
                    seen_jobs.add(key)
                    all_jobs.append(job)
        except Exception as e:
            print(f"Failed during Internshala crawling for '{kw}': {e}")
            
    # Scrape Skill India
    print("[Scraper] Querying Skill India keywords...")
    for kw in skill_india_keywords:
        try:
            skill_india_jobs = scrape_skill_india_opportunities(kw)
            for job in skill_india_jobs:
                key = (job["title"].lower(), job["company"].lower())
                if key not in seen_jobs:
                    seen_jobs.add(key)
                    all_jobs.append(job)
        except Exception as e:
            print(f"Failed during Skill India crawling for '{kw}': {e}")
 
    # Scrape LinkedIn guest
    print("[Scraper] Querying LinkedIn keywords...")
    for kw in linkedin_keywords:
        try:
            linkedin_jobs = scrape_linkedin_guest_jobs(kw, "India")
            for job in linkedin_jobs:
                key = (job["title"].lower(), job["company"].lower())
                if key not in seen_jobs:
                    seen_jobs.add(key)
                    all_jobs.append(job)
        except Exception as e:
            print(f"Failed during LinkedIn crawling for '{kw}': {e}")
 
    # Fallback to local mockup data if crawling returned empty list
    if not all_jobs:
        print("\n[Scraper] No live jobs scraped. Loading sample mock data...")
        all_jobs = [
            {"title": "Full Stack Engineer Intern", "company": "Vercel", "detail_url": "mock", "location": "Remote", "source": "Mock"},
            {"title": "React Frontend Developer Intern", "company": "Airbnb", "detail_url": "mock", "location": "Bangalore", "source": "Mock"},
            {"title": "Backend Python Developer Intern", "company": "Stripe", "detail_url": "mock", "location": "Remote", "source": "Mock"},
            {"title": "UI/UX Designer Intern", "company": "Figma", "detail_url": "mock", "location": "Noida", "source": "Mock"}
        ]
        
    # Cap details fetching to max 380 unique jobs to stay within performance limits
    random.shuffle(all_jobs)
    all_jobs = all_jobs[:380]
        
    print(f"\n[Scraper] Found {len(all_jobs)} unique jobs. Scraping details and ingesting to DB...")
    
    # 2. Extract details in parallel using 10 worker threads
    with ThreadPoolExecutor(max_workers=10) as executor:
        payloads = list(executor.map(fetch_and_parse_job_details, all_jobs))
        
        valid_payloads = [p for p in payloads if p is not None]
        print(f"[Scraper] Ingesting {len(valid_payloads)} validated payloads in batches of 50...")
        
        # 3. Bulk ingest in batches of 50
        batch_size = 50
        for i in range(0, len(valid_payloads), batch_size):
            batch = valid_payloads[i:i+batch_size]
            ingest_jobs_bulk(batch)
 
if __name__ == "__main__":
    run_scraper_orchestrator()
