-- Large-scale seed data for stress-testing the recommendation engine.
-- 10 companies, 50 internships, 60+ skills, and full internship_skills mappings.
-- Run: psql "$DATABASE_URL" -f seed/recommendation_stress_test.sql
-- Safe to re-run (ON CONFLICT guards).

BEGIN;

-- ===========================================================================
-- COMPANIES (10 diverse employers)
-- ===========================================================================
INSERT INTO companies (id, name, description, industry, website) VALUES
(
    'ca000000-0001-4000-8000-000000000001'::uuid,
    'TechVista Solutions',
    'A leading software consultancy specializing in enterprise cloud solutions, microservices architecture, and digital transformation. We serve Fortune 500 clients across MENA and Europe with scalable platforms built on AWS and Azure.',
    'Software & Cloud',
    'https://techvista.example.com'
),
(
    'ca000000-0001-4000-8000-000000000002'::uuid,
    'GreenLeaf Analytics',
    'Environmental data science startup that uses satellite imagery, machine learning, and IoT sensor networks to monitor deforestation, water quality, and urban heat islands across the Middle East.',
    'Environmental Tech',
    'https://greenleaf.example.com'
),
(
    'ca000000-0001-4000-8000-000000000003'::uuid,
    'MediBridge Health',
    'Regional hospital network operating 12 facilities with integrated telemedicine and AI-assisted diagnostics. Our innovation lab develops patient management platforms and clinical decision support tools.',
    'Healthcare & MedTech',
    'https://medibridge.example.com'
),
(
    'ca000000-0001-4000-8000-000000000004'::uuid,
    'FinEdge Capital',
    'Fintech company offering algorithmic trading, risk analytics, and mobile-first banking solutions to underserved markets in Palestine and Jordan. Built on real-time streaming and low-latency infrastructure.',
    'Fintech & Banking',
    'https://finedge.example.com'
),
(
    'ca000000-0001-4000-8000-000000000005'::uuid,
    'CreativeMinds Agency',
    'Full-service digital marketing and branding agency. We design campaigns for luxury hospitality, fashion, and tech brands combining data-driven strategy with award-winning creative execution.',
    'Marketing & Design',
    'https://creativeminds.example.com'
),
(
    'ca000000-0001-4000-8000-000000000006'::uuid,
    'BuildRight Engineering',
    'Civil and structural engineering firm specializing in seismic-resilient commercial buildings, highway infrastructure, and sustainable urban planning across the Levant.',
    'Civil Engineering',
    'https://buildright.example.com'
),
(
    'ca000000-0001-4000-8000-000000000007'::uuid,
    'EduSphere Learning',
    'EdTech platform delivering adaptive learning experiences to 200K+ university students. Our stack includes React, Python ML pipelines, and a custom LMS with analytics dashboards.',
    'Education Technology',
    'https://edusphere.example.com'
),
(
    'ca000000-0001-4000-8000-000000000008'::uuid,
    'CyberFort Security',
    'Cybersecurity firm providing penetration testing, SOC-as-a-service, and compliance auditing (ISO 27001, PCI-DSS) for banks, telecoms, and government agencies.',
    'Cybersecurity',
    'https://cyberfort.example.com'
),
(
    'ca000000-0001-4000-8000-000000000009'::uuid,
    'LogiFlow Supply Co.',
    'Third-party logistics and supply chain optimization company. We run 8 fulfillment centers with WMS integration, route optimization AI, and real-time fleet tracking across the region.',
    'Logistics & Supply Chain',
    'https://logiflow.example.com'
),
(
    'ca000000-0001-4000-8000-000000000010'::uuid,
    'Arabesque Media',
    'Independent media house producing documentary films, podcasts, and investigative journalism. Our digital team handles streaming infrastructure, CMS platforms, and audience analytics.',
    'Media & Entertainment',
    'https://arabesque.example.com'
)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- SKILLS (comprehensive list across all domains)
-- ===========================================================================
INSERT INTO skills (name, category) VALUES
    -- Technology
    ('JavaScript', 'Technology'),
    ('TypeScript', 'Technology'),
    ('React', 'Technology'),
    ('Node.js', 'Technology'),
    ('Python', 'Technology'),
    ('SQL', 'Technology'),
    ('PostgreSQL', 'Technology'),
    ('MongoDB', 'Technology'),
    ('Docker', 'Technology'),
    ('Kubernetes', 'Technology'),
    ('Git', 'Technology'),
    ('Linux', 'Technology'),
    ('REST APIs', 'Technology'),
    ('GraphQL', 'Technology'),
    ('AWS', 'Technology'),
    ('Azure', 'Technology'),
    ('Java', 'Technology'),
    ('Spring Boot', 'Technology'),
    ('C++', 'Technology'),
    ('C#', 'Technology'),
    ('.NET', 'Technology'),
    ('Machine Learning', 'Technology'),
    ('Deep Learning', 'Technology'),
    ('TensorFlow', 'Technology'),
    ('PyTorch', 'Technology'),
    ('HTML', 'Technology'),
    ('CSS', 'Technology'),
    ('Agile', 'Technology'),
    ('Software Testing', 'Technology'),
    ('CI/CD', 'Technology'),
    ('Cybersecurity', 'Technology'),
    ('Mobile Development', 'Technology'),
    ('React Native', 'Technology'),
    ('Flutter', 'Technology'),
    ('Swift', 'Technology'),
    ('Kotlin', 'Technology'),
    ('Data Structures', 'Technology'),
    ('Algorithms', 'Technology'),
    ('Redis', 'Technology'),
    ('Kafka', 'Technology'),
    ('Elasticsearch', 'Technology'),
    ('Terraform', 'Technology'),
    ('Go', 'Technology'),
    ('Rust', 'Technology'),
    ('Next.js', 'Technology'),
    ('Vue.js', 'Technology'),
    ('Angular', 'Technology'),
    ('PHP', 'Technology'),
    ('Laravel', 'Technology'),
    ('Django', 'Technology'),
    ('FastAPI', 'Technology'),
    ('Pandas', 'Technology'),
    ('NumPy', 'Technology'),
    ('Scikit-learn', 'Technology'),
    ('NLP', 'Technology'),
    ('Computer Vision', 'Technology'),
    ('Power BI', 'Technology'),
    ('Tableau', 'Technology'),
    -- Engineering
    ('AutoCAD', 'Engineering'),
    ('Structural Analysis', 'Engineering'),
    ('Site Supervision', 'Engineering'),
    ('Revit', 'Engineering'),
    ('ETABS', 'Engineering'),
    ('Primavera P6', 'Engineering'),
    ('MATLAB', 'Engineering'),
    -- Business & Finance
    ('Financial Modeling', 'Finance'),
    ('Microsoft Excel', 'Finance'),
    ('Accounting', 'Finance'),
    ('Risk Management', 'Finance'),
    ('Blockchain', 'Finance'),
    ('Market Research', 'Business'),
    ('Business Analysis', 'Business'),
    ('Project Management', 'Business'),
    ('Scrum', 'Business'),
    -- Marketing & Design
    ('Content Writing', 'Marketing'),
    ('Social Media', 'Marketing'),
    ('SEO', 'Marketing'),
    ('Google Analytics', 'Marketing'),
    ('Adobe Illustrator', 'Design'),
    ('Adobe Photoshop', 'Design'),
    ('Figma', 'Design'),
    ('UI/UX Design', 'Design'),
    ('Branding', 'Design'),
    ('Video Editing', 'Design'),
    ('After Effects', 'Design'),
    -- Healthcare
    ('Patient Care', 'Healthcare'),
    ('Clinical Documentation', 'Healthcare'),
    ('HIPAA Compliance', 'Healthcare'),
    ('Medical Imaging', 'Healthcare'),
    ('Bioinformatics', 'Healthcare'),
    -- Operations & Supply Chain
    ('Inventory Management', 'Supply Chain'),
    ('Procurement', 'Supply Chain'),
    ('Route Optimization', 'Supply Chain'),
    ('Warehouse Management', 'Supply Chain'),
    -- Environment
    ('GIS', 'Environment'),
    ('Remote Sensing', 'Environment'),
    ('Environmental Impact Assessment', 'Environment'),
    -- General
    ('Report Writing', 'General'),
    ('Data Analysis', 'Technology'),
    ('Communication', 'General'),
    ('Customer Service', 'Operations'),
    ('Event Planning', 'Hospitality'),
    ('Teaching', 'Education'),
    ('Curriculum Design', 'Education'),
    ('Public Speaking', 'General'),
    ('Technical Writing', 'General'),
    ('Research Methods', 'General')
ON CONFLICT (name) DO NOTHING;

-- ===========================================================================
-- INTERNSHIPS (50 listings — rich descriptions, varied deadlines & types)
-- ===========================================================================
INSERT INTO internships (
    id, company_id, university_id, title, description, requirements, location,
    internship_type, status, application_deadline
) VALUES

-- ─── TechVista Solutions (5 internships) ────────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000001'::uuid,
    'ca000000-0001-4000-8000-000000000001'::uuid,
    NULL,
    'Full-Stack Engineer Intern (React + Node.js)',
    'Join our Platform Engineering team to build and ship production features for our SaaS dashboard used by 50+ enterprise clients. You will work in 2-week sprints, participate in code reviews, write unit and integration tests, and deploy through our CI/CD pipeline. The stack includes React 18 with TypeScript on the frontend, Node.js with Express and PostgreSQL on the backend, all containerized with Docker and deployed to AWS ECS. You will gain hands-on experience with real-world distributed systems, event-driven architecture using Kafka, and observability tools like Datadog. Mentorship from senior engineers and weekly tech talks included.',
    'JavaScript, TypeScript, React, Node.js, PostgreSQL, Git, Docker, REST APIs, CI/CD, Agile methodology, strong problem-solving skills',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '14 days')::date
),
(
    'bb000000-0001-4000-8000-000000000002'::uuid,
    'ca000000-0001-4000-8000-000000000001'::uuid,
    NULL,
    'Cloud Infrastructure & DevOps Intern',
    'Work with our Site Reliability team to maintain and improve infrastructure that serves 2M+ API requests/day. Responsibilities include writing Terraform modules for AWS resources, building Helm charts for Kubernetes deployments, automating incident response runbooks, and monitoring system health with Prometheus and Grafana. You will learn how to manage production systems at scale, handle blue-green deployments, implement canary releases, and design disaster recovery strategies. Ideal for someone passionate about automation, Linux systems, and cloud-native architecture.',
    'Linux, AWS, Docker, Kubernetes, Terraform, CI/CD, Git, Python scripting, networking fundamentals, strong analytical thinking',
    'Ramallah',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '21 days')::date
),
(
    'bb000000-0001-4000-8000-000000000003'::uuid,
    'ca000000-0001-4000-8000-000000000001'::uuid,
    NULL,
    'Backend API Developer Intern (Python/FastAPI)',
    'Design and implement RESTful microservices for our next-generation analytics platform. You will model relational schemas in PostgreSQL, build async endpoints with FastAPI, implement authentication/authorization middleware, write comprehensive test suites with pytest, and document APIs with OpenAPI specs. The team follows domain-driven design principles and you will participate in architecture decision records. Exposure to Redis caching, Celery task queues, and Elasticsearch for full-text search included.',
    'Python, FastAPI, SQL, PostgreSQL, Redis, Docker, Git, REST APIs, Software Testing, Linux',
    'Remote — Global',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '30 days')::date
),
(
    'bb000000-0001-4000-8000-000000000004'::uuid,
    'ca000000-0001-4000-8000-000000000001'::uuid,
    NULL,
    'Frontend Performance & Accessibility Intern',
    'Our Design Systems team needs someone to audit and improve the performance of our component library used by 8 internal products. Tasks include profiling bundle sizes, implementing code-splitting and lazy loading, running Lighthouse and axe audits for WCAG 2.1 AA compliance, fixing accessibility issues (keyboard navigation, screen reader support, color contrast), and writing Storybook stories for visual regression testing. You will ship improvements that affect 200K+ users.',
    'React, TypeScript, HTML, CSS, JavaScript, Git, Agile, accessibility fundamentals, performance profiling, Figma',
    'Nablus',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '18 days')::date
),
(
    'bb000000-0001-4000-8000-000000000005'::uuid,
    'ca000000-0001-4000-8000-000000000001'::uuid,
    NULL,
    'Mobile App Developer Intern (React Native)',
    'Build cross-platform features for our mobile field-service app used by 3,000+ technicians. You will implement offline-first data sync using WatermelonDB, integrate push notifications, build camera-based barcode scanning, and optimize list rendering for large datasets. The codebase uses React Native with TypeScript, Redux Toolkit for state management, and React Navigation. You will collaborate with the backend team on GraphQL subscriptions for real-time updates.',
    'React Native, TypeScript, JavaScript, Git, REST APIs, Mobile Development, Redux, GraphQL, offline storage patterns',
    'Bethlehem',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '25 days')::date
),

-- ─── GreenLeaf Analytics (5 internships) ────────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000006'::uuid,
    'ca000000-0001-4000-8000-000000000002'::uuid,
    NULL,
    'Data Science Intern — Environmental Monitoring',
    'Analyze time-series data from 500+ IoT sensors measuring air quality, soil moisture, and water contamination levels across 3 countries. You will clean and preprocess large datasets using Pandas and NumPy, build predictive models with scikit-learn and XGBoost, create interactive dashboards with Plotly and Streamlit, and write technical reports for government stakeholders. Experience working with geospatial data (GeoPandas, Folium) is a plus. Your models will directly influence environmental policy recommendations.',
    'Python, Pandas, NumPy, Scikit-learn, Data Analysis, SQL, GIS, Machine Learning, data visualization, statistical methods',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '35 days')::date
),
(
    'bb000000-0001-4000-8000-000000000007'::uuid,
    'ca000000-0001-4000-8000-000000000002'::uuid,
    NULL,
    'GIS & Remote Sensing Analyst Intern',
    'Process satellite imagery (Sentinel-2, Landsat) to map vegetation cover changes, urban sprawl, and flood risk zones. You will use QGIS and ArcGIS Pro for spatial analysis, write Python scripts with Rasterio and GDAL for batch processing, build web maps with Leaflet/MapboxGL, and produce monthly monitoring reports. The role involves fieldwork coordination for ground-truthing campaigns and collaboration with local environmental authorities.',
    'GIS, Remote Sensing, Python, Environmental Impact Assessment, Report Writing, data interpretation, QGIS, field data collection',
    'Hebron',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '28 days')::date
),
(
    'bb000000-0001-4000-8000-000000000008'::uuid,
    'ca000000-0001-4000-8000-000000000002'::uuid,
    NULL,
    'ML Engineer Intern — Satellite Image Classification',
    'Train deep learning models (U-Net, ResNet) to classify land use from satellite imagery at 10m resolution. You will work with TensorFlow and PyTorch, manage training pipelines on GPU clusters, implement data augmentation strategies for small labeled datasets, evaluate model performance with IoU and F1 metrics, and deploy inference endpoints using FastAPI and Docker. The models power our deforestation early-warning system used by 5 NGOs.',
    'Python, TensorFlow, PyTorch, Deep Learning, Computer Vision, Docker, Linux, Git, NumPy, GPU computing',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '42 days')::date
),
(
    'bb000000-0001-4000-8000-000000000009'::uuid,
    'ca000000-0001-4000-8000-000000000002'::uuid,
    NULL,
    'IoT & Embedded Systems Intern',
    'Design and deploy sensor nodes for our environmental monitoring network. You will program ESP32 microcontrollers in C++, implement LoRaWAN communication protocols, build MQTT data ingestion pipelines with Node.js, and create real-time dashboards. Responsibilities include PCB prototyping, power management for solar-powered nodes, and field deployment/maintenance. You will work at the intersection of hardware and cloud.',
    'C++, Linux, Python, IoT protocols (MQTT, LoRaWAN), Node.js, Git, electronics basics, problem-solving',
    'Nablus',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '20 days')::date
),
(
    'bb000000-0001-4000-8000-000000000010'::uuid,
    'ca000000-0001-4000-8000-000000000002'::uuid,
    NULL,
    'Environmental Data Platform Intern (Backend)',
    'Build the data ingestion and API layer for our unified environmental monitoring platform. Stack: Python (FastAPI), PostgreSQL with PostGIS extensions, TimescaleDB for time-series data, Redis for caching, and Celery for async processing. You will design database schemas for sensor readings, implement data validation pipelines, build admin APIs for sensor management, and write integration tests. Deployed on AWS with Terraform.',
    'Python, FastAPI, PostgreSQL, SQL, Docker, Redis, Git, REST APIs, Linux, data engineering concepts',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '32 days')::date
),

-- ─── MediBridge Health (5 internships) ──────────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000011'::uuid,
    'ca000000-0001-4000-8000-000000000003'::uuid,
    NULL,
    'Health Informatics Software Intern',
    'Develop features for our electronic health record (EHR) system serving 12 hospitals and 500K+ patient records. You will build React components for clinical workflows, implement HL7 FHIR data integrations, write Node.js middleware for secure data exchange, ensure HIPAA compliance in all code, and participate in clinical user testing sessions. Understanding of healthcare data standards and privacy regulations is highly valued.',
    'React, TypeScript, Node.js, SQL, PostgreSQL, REST APIs, Git, HIPAA Compliance, Agile, healthcare data familiarity',
    'Jerusalem',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '40 days')::date
),
(
    'bb000000-0001-4000-8000-000000000012'::uuid,
    'ca000000-0001-4000-8000-000000000003'::uuid,
    NULL,
    'Clinical Data Analyst Intern',
    'Analyze patient outcomes data to identify trends, optimize treatment pathways, and support quality improvement initiatives. You will query data warehouses using SQL, build dashboards in Power BI and Tableau, perform statistical analysis with Python (scipy, statsmodels), create automated reporting pipelines, and present findings to clinical leadership. You must understand patient confidentiality requirements and de-identification protocols.',
    'SQL, Python, Data Analysis, Power BI, Tableau, statistical methods, Report Writing, Clinical Documentation, HIPAA Compliance',
    'Jerusalem',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '38 days')::date
),
(
    'bb000000-0001-4000-8000-000000000013'::uuid,
    'ca000000-0001-4000-8000-000000000003'::uuid,
    NULL,
    'AI in Medical Imaging Research Intern',
    'Join our research lab developing computer vision models for automated X-ray and CT scan analysis. You will annotate medical imaging datasets, train convolutional neural networks using PyTorch, implement explainability methods (Grad-CAM, SHAP), evaluate model sensitivity/specificity, and prepare papers for medical informatics conferences. Collaboration with radiologists ensures clinical relevance of your models.',
    'Python, PyTorch, Deep Learning, Computer Vision, Medical Imaging, Linux, Git, research methodology, scientific writing',
    'Jerusalem',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '50 days')::date
),
(
    'bb000000-0001-4000-8000-000000000014'::uuid,
    'ca000000-0001-4000-8000-000000000003'::uuid,
    NULL,
    'Telemedicine Platform Intern (Full-Stack)',
    'Build features for our video consultation platform connecting patients with specialists across remote areas. You will implement WebRTC video calling, build scheduling UIs with React, develop appointment management APIs in Node.js, integrate payment gateways, and handle real-time notifications with Socket.io. Must handle 200+ concurrent sessions with low latency.',
    'React, Node.js, TypeScript, PostgreSQL, REST APIs, Git, WebRTC, real-time systems, Docker, Agile',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '22 days')::date
),
(
    'bb000000-0001-4000-8000-000000000015'::uuid,
    'ca000000-0001-4000-8000-000000000003'::uuid,
    NULL,
    'Bioinformatics & Genomics Intern',
    'Support our precision medicine initiative by analyzing genomic sequencing data. You will build bioinformatics pipelines using Nextflow, process VCF files, perform variant annotation with databases like ClinVar and gnomAD, create visualization tools for clinicians, and maintain analysis environments with Docker/Singularity. Python and R scripting for statistical genetics required.',
    'Python, Bioinformatics, Linux, Docker, Git, Data Analysis, statistical methods, SQL, scripting, research methodology',
    'Nablus',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '45 days')::date
),

-- ─── FinEdge Capital (5 internships) ────────────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000016'::uuid,
    'ca000000-0001-4000-8000-000000000004'::uuid,
    NULL,
    'Quantitative Trading Systems Intern',
    'Develop components of our algorithmic trading engine processing 10K+ market events per second. You will implement order matching logic in C++, build backtesting frameworks in Python, analyze historical market data for alpha signals, optimize latency-critical code paths, and write unit tests for financial calculations. Exposure to FIX protocol, market microstructure concepts, and real-time streaming with Kafka.',
    'C++, Python, SQL, Algorithms, Data Structures, Linux, Git, financial markets understanding, low-latency systems, Kafka',
    'Ramallah',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '30 days')::date
),
(
    'bb000000-0001-4000-8000-000000000017'::uuid,
    'ca000000-0001-4000-8000-000000000004'::uuid,
    NULL,
    'Fintech Backend Engineer Intern (Go/Kafka)',
    'Build microservices for our real-time payments processing pipeline handling $2M+ daily transaction volume. You will write Go services with clean architecture, implement event sourcing with Kafka, design PostgreSQL schemas for audit trails, build reconciliation systems, and write end-to-end tests. Security-first mindset required: encryption at rest/transit, PCI-DSS awareness, and input sanitization.',
    'Go, SQL, PostgreSQL, Kafka, Docker, Kubernetes, Git, REST APIs, Linux, security awareness',
    'Ramallah',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '28 days')::date
),
(
    'bb000000-0001-4000-8000-000000000018'::uuid,
    'ca000000-0001-4000-8000-000000000004'::uuid,
    NULL,
    'Mobile Banking App Intern (Flutter)',
    'Ship features for our mobile banking app serving 150K+ active users. You will build responsive UIs with Flutter and Dart, implement biometric authentication, integrate with our REST/GraphQL APIs, handle offline transaction queuing, write widget tests, and collaborate with UX designers on user journey optimization. App store deployment experience is a plus.',
    'Flutter, Mobile Development, REST APIs, Git, UI/UX Design, Agile, GraphQL, testing, Dart, problem-solving',
    'Remote — MENA',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '15 days')::date
),
(
    'bb000000-0001-4000-8000-000000000019'::uuid,
    'ca000000-0001-4000-8000-000000000004'::uuid,
    NULL,
    'Risk Analytics & ML Intern',
    'Build machine learning models for credit scoring and fraud detection. You will engineer features from transaction data, train gradient boosting and neural network models, implement real-time scoring APIs, monitor model drift, and create explainability reports for regulators. Tools: Python, scikit-learn, XGBoost, PostgreSQL, Airflow for pipeline orchestration, and MLflow for experiment tracking.',
    'Python, Machine Learning, Scikit-learn, SQL, Data Analysis, Pandas, NumPy, Docker, Git, statistical methods',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '33 days')::date
),
(
    'bb000000-0001-4000-8000-000000000020'::uuid,
    'ca000000-0001-4000-8000-000000000004'::uuid,
    NULL,
    'Blockchain & Smart Contracts Intern',
    'Develop and audit smart contracts for our decentralized lending protocol. You will write Solidity contracts, build test suites with Hardhat, implement frontend integrations using ethers.js and React, analyze gas optimization strategies, and participate in security audits. Understanding of DeFi concepts (AMMs, flash loans, yield farming) and Ethereum EVM internals is highly valued.',
    'JavaScript, React, Blockchain, Git, Software Testing, Algorithms, SQL, Solidity, security awareness, Linux',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '26 days')::date
),

-- ─── CreativeMinds Agency (5 internships) ───────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000021'::uuid,
    'ca000000-0001-4000-8000-000000000005'::uuid,
    NULL,
    'Digital Marketing & SEO Intern',
    'Manage SEO strategy and content marketing for 8 client accounts. You will conduct keyword research using Ahrefs and SEMrush, write and optimize blog content for search rankings, set up and analyze Google Analytics 4 campaigns, manage social media calendars across Instagram, LinkedIn, and TikTok, create monthly performance reports, and A/B test landing pages for conversion optimization.',
    'SEO, Content Writing, Social Media, Google Analytics, Market Research, communication, data interpretation, creativity, HTML basics',
    'Bethlehem',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '20 days')::date
),
(
    'bb000000-0001-4000-8000-000000000022'::uuid,
    'ca000000-0001-4000-8000-000000000005'::uuid,
    NULL,
    'UI/UX Design Intern',
    'Design user interfaces for web and mobile products across luxury hospitality and e-commerce clients. You will conduct user research interviews, create personas and journey maps, build wireframes and high-fidelity prototypes in Figma, run usability testing sessions, design component libraries and design systems, and collaborate closely with developers on implementation handoff.',
    'Figma, UI/UX Design, Adobe Illustrator, Adobe Photoshop, Branding, user research, prototyping, communication, visual design principles',
    'Ramallah',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '16 days')::date
),
(
    'bb000000-0001-4000-8000-000000000023'::uuid,
    'ca000000-0001-4000-8000-000000000005'::uuid,
    NULL,
    'Video Production & Motion Graphics Intern',
    'Produce social media video content, brand videos, and animated explainers for client campaigns. You will shoot and edit video using Adobe Premiere Pro, create motion graphics and kinetic typography in After Effects, design thumbnails and social assets in Photoshop, manage content calendars, and handle basic color grading and sound mixing. Portfolio showcasing creativity required.',
    'Video Editing, After Effects, Adobe Photoshop, Social Media, Content Writing, creativity, storytelling, time management',
    'Bethlehem',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '12 days')::date
),
(
    'bb000000-0001-4000-8000-000000000024'::uuid,
    'ca000000-0001-4000-8000-000000000005'::uuid,
    NULL,
    'Web Developer Intern (WordPress & E-Commerce)',
    'Build and maintain client websites on WordPress and Shopify platforms. You will customize themes with PHP/CSS, implement WooCommerce stores with payment integrations, optimize page speed (Core Web Vitals), set up Google Tag Manager tracking, manage hosting environments, and provide client training. Some React/Next.js for headless CMS projects.',
    'HTML, CSS, JavaScript, PHP, SEO, Git, WordPress, e-commerce, Google Analytics, problem-solving',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '19 days')::date
),
(
    'bb000000-0001-4000-8000-000000000025'::uuid,
    'ca000000-0001-4000-8000-000000000005'::uuid,
    NULL,
    'Brand Strategy & Research Intern',
    'Support brand strategy development for new client pitches and ongoing accounts. You will conduct competitive landscape analysis, build consumer insight reports from survey data, create brand positioning documents, present strategic recommendations to clients, and assist with naming and verbal identity projects. Combines analytical thinking with creative expression.',
    'Market Research, Branding, Content Writing, Communication, Report Writing, Public Speaking, Google Analytics, data interpretation, strategic thinking',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '24 days')::date
),

-- ─── BuildRight Engineering (5 internships) ─────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000026'::uuid,
    'ca000000-0001-4000-8000-000000000006'::uuid,
    NULL,
    'Structural Engineering Intern',
    'Assist senior engineers with structural analysis and design of 5-20 story commercial buildings in seismic Zone 3. You will model structures in ETABS and SAP2000, prepare reinforcement detail drawings in AutoCAD and Revit, perform load calculations per ACI 318 and IBC codes, draft calculation reports, and conduct site visits to verify construction matches design intent. Exposure to post-tensioned slabs and steel connections.',
    'Structural Analysis, AutoCAD, Revit, ETABS, Site Supervision, Report Writing, MATLAB, engineering judgment, attention to detail',
    'Nablus',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '35 days')::date
),
(
    'bb000000-0001-4000-8000-000000000027'::uuid,
    'ca000000-0001-4000-8000-000000000006'::uuid,
    NULL,
    'Transportation & Highway Design Intern',
    'Support the highway infrastructure team on a 15km road improvement project. You will perform traffic impact studies, design horizontal and vertical alignments in Civil 3D, prepare quantity takeoffs and cost estimates, coordinate with environmental consultants on EIA requirements, and assist with contractor submittals review. Field visits for surveying and quality control inspections.',
    'AutoCAD, GIS, Report Writing, Site Supervision, Environmental Impact Assessment, Microsoft Excel, Primavera P6, civil engineering fundamentals',
    'Hebron',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '30 days')::date
),
(
    'bb000000-0001-4000-8000-000000000028'::uuid,
    'ca000000-0001-4000-8000-000000000006'::uuid,
    NULL,
    'BIM Coordinator Intern',
    'Manage Building Information Models for a mixed-use development project (residential + commercial). You will maintain the central Revit model, coordinate clash detection between architectural, structural, and MEP disciplines using Navisworks, generate construction documents, prepare 4D scheduling linked to Primavera P6, and train junior staff on BIM standards. Experience with Dynamo scripting is a plus.',
    'Revit, AutoCAD, Project Management, Primavera P6, Report Writing, communication, 3D modeling, coordination skills',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '27 days')::date
),
(
    'bb000000-0001-4000-8000-000000000029'::uuid,
    'ca000000-0001-4000-8000-000000000006'::uuid,
    NULL,
    'Construction Project Controls Intern',
    'Track schedules, budgets, and progress for 3 concurrent projects worth $12M total. You will update Primavera P6 schedules, prepare earned value management (EVM) reports, process change orders, monitor contractor performance against KPIs, and present monthly progress to clients. Strong Excel skills for cost tracking and pivot table analysis. Will use Power BI for executive dashboards.',
    'Microsoft Excel, Primavera P6, Project Management, Report Writing, Power BI, data interpretation, Financial Modeling, communication',
    'Nablus',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '22 days')::date
),
(
    'bb000000-0001-4000-8000-000000000030'::uuid,
    'ca000000-0001-4000-8000-000000000006'::uuid,
    NULL,
    'Sustainable Design & Green Building Intern',
    'Support LEED certification process for a new university campus building. You will perform energy modeling using EnergyPlus, evaluate daylighting with Radiance simulations, calculate water efficiency credits, prepare documentation for LEED submittal, and research renewable energy integration (solar PV sizing, heat pump feasibility). Background in mechanical or architectural engineering preferred.',
    'Environmental Impact Assessment, MATLAB, AutoCAD, Report Writing, Research Methods, data analysis, sustainability knowledge, Microsoft Excel',
    'Bethlehem',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '40 days')::date
),

-- ─── EduSphere Learning (5 internships) ─────────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000031'::uuid,
    'ca000000-0001-4000-8000-000000000007'::uuid,
    NULL,
    'Learning Platform Frontend Intern (React/Next.js)',
    'Build interactive learning experiences for 200K+ students. You will develop quiz engines, progress trackers, and video annotation tools using React and Next.js. Responsibilities include implementing responsive layouts, integrating LTI standards for LMS interoperability, building accessible components (ARIA patterns), and optimizing Core Web Vitals for mobile users in low-bandwidth areas.',
    'React, Next.js, TypeScript, HTML, CSS, Git, Agile, accessibility, JavaScript, REST APIs',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '18 days')::date
),
(
    'bb000000-0001-4000-8000-000000000032'::uuid,
    'ca000000-0001-4000-8000-000000000007'::uuid,
    NULL,
    'Adaptive Learning ML Intern',
    'Develop machine learning models that personalize content difficulty and sequencing for each learner. You will analyze learning event logs, build knowledge tracing models (BKT, DKT), implement spaced repetition algorithms, train recommendation systems using collaborative filtering, and run A/B tests measuring learning outcome improvements. Python, pandas, and experiment design skills essential.',
    'Python, Machine Learning, Pandas, NumPy, SQL, Data Analysis, Scikit-learn, Git, statistical methods, research methodology',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '36 days')::date
),
(
    'bb000000-0001-4000-8000-000000000033'::uuid,
    'ca000000-0001-4000-8000-000000000007'::uuid,
    NULL,
    'Backend Infrastructure Intern (Node.js/PostgreSQL)',
    'Scale our learning platform backend to handle 50K concurrent users during exam periods. You will optimize slow SQL queries, implement database connection pooling, build caching layers with Redis, set up horizontal scaling with Kubernetes, write load tests with k6, and implement circuit breaker patterns for external service calls. Real production impact from day one.',
    'Node.js, PostgreSQL, SQL, Redis, Docker, Kubernetes, Git, Linux, REST APIs, performance optimization',
    'Nablus',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '25 days')::date
),
(
    'bb000000-0001-4000-8000-000000000034'::uuid,
    'ca000000-0001-4000-8000-000000000007'::uuid,
    NULL,
    'Instructional Design & Content Intern',
    'Create engaging educational content for our computer science and mathematics courses. You will design lesson plans using backward design methodology, write interactive coding exercises, produce explainer scripts for video production, build assessment rubrics, and analyze student performance data to identify content gaps. Combines pedagogy with technology.',
    'Curriculum Design, Teaching, Content Writing, Communication, Research Methods, data interpretation, Python basics, creative problem-solving',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '30 days')::date
),
(
    'bb000000-0001-4000-8000-000000000035'::uuid,
    'ca000000-0001-4000-8000-000000000007'::uuid,
    NULL,
    'Analytics & Data Engineering Intern',
    'Build data pipelines that track learning engagement across our platform. You will design dimensional models in PostgreSQL, build ETL workflows with Python and Airflow, create real-time dashboards in Tableau, implement event tracking schemas, and automate weekly stakeholder reports. Data quality monitoring and anomaly detection are key responsibilities.',
    'SQL, Python, Data Analysis, Tableau, PostgreSQL, Git, Docker, Linux, data engineering, Pandas',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '28 days')::date
),

-- ─── CyberFort Security (5 internships) ─────────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000036'::uuid,
    'ca000000-0001-4000-8000-000000000008'::uuid,
    NULL,
    'Penetration Testing Intern',
    'Conduct authorized security assessments against client web applications, APIs, and networks. You will use tools like Burp Suite, Nmap, and Metasploit, write custom exploitation scripts in Python, identify OWASP Top 10 vulnerabilities, produce detailed remediation reports, and present findings to technical and executive audiences. Requires responsible disclosure ethics and CTF experience is highly valued.',
    'Cybersecurity, Python, Linux, Software Testing, networking, Algorithms, Report Writing, ethical hacking, scripting, problem-solving',
    'Ramallah',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '20 days')::date
),
(
    'bb000000-0001-4000-8000-000000000037'::uuid,
    'ca000000-0001-4000-8000-000000000008'::uuid,
    NULL,
    'SOC Analyst Intern (Security Operations Center)',
    'Monitor and triage security events in our 24/7 SOC serving 15 enterprise clients. You will analyze SIEM alerts (Splunk/Elastic), investigate suspicious network traffic, write detection rules and playbooks, perform malware triage, escalate incidents, and produce shift reports. Understanding of MITRE ATT&CK framework, network protocols (TCP/IP, DNS, HTTP), and log analysis essential.',
    'Cybersecurity, Linux, Elasticsearch, Python, Report Writing, networking, data analysis, incident response, analytical thinking',
    'Jerusalem',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '17 days')::date
),
(
    'bb000000-0001-4000-8000-000000000038'::uuid,
    'ca000000-0001-4000-8000-000000000008'::uuid,
    NULL,
    'Security Automation & DevSecOps Intern',
    'Integrate security into CI/CD pipelines and automate vulnerability management. You will build GitHub Actions workflows for SAST/DAST scanning, write Python scripts for automated compliance checks, implement container image scanning with Trivy, manage secrets with HashiCorp Vault, and create security metrics dashboards. Help engineering teams shift security left without slowing delivery.',
    'Python, CI/CD, Docker, Linux, Git, Cybersecurity, Terraform, REST APIs, Kubernetes, automation',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '23 days')::date
),
(
    'bb000000-0001-4000-8000-000000000039'::uuid,
    'ca000000-0001-4000-8000-000000000008'::uuid,
    NULL,
    'Application Security Research Intern',
    'Research and discover vulnerabilities in web frameworks and open-source libraries. You will perform source code auditing, write proof-of-concept exploits, submit CVEs through responsible disclosure, blog about your findings, and contribute to our internal vulnerability database. Focus areas: authentication bypasses, deserialization attacks, SSRF, and prototype pollution in Node.js.',
    'JavaScript, Node.js, Python, Cybersecurity, Software Testing, Git, Linux, Algorithms, research methodology, technical writing',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '31 days')::date
),
(
    'bb000000-0001-4000-8000-000000000040'::uuid,
    'ca000000-0001-4000-8000-000000000008'::uuid,
    NULL,
    'Cloud Security & Compliance Intern',
    'Audit and harden cloud infrastructure for clients migrating to AWS and Azure. You will assess IAM policies, review network security groups, implement CIS benchmark controls, write Terraform modules for secure-by-default configurations, prepare ISO 27001 documentation, and conduct access reviews. Understanding of shared responsibility models and cloud-native security services.',
    'AWS, Azure, Terraform, Linux, Cybersecurity, Report Writing, Python, Git, compliance frameworks, security architecture',
    'Remote — MENA',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '35 days')::date
),

-- ─── LogiFlow Supply Co. (5 internships) ────────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000041'::uuid,
    'ca000000-0001-4000-8000-000000000009'::uuid,
    NULL,
    'Supply Chain Data Analyst Intern',
    'Optimize warehouse operations and delivery routes using data-driven approaches. You will analyze order fulfillment data in SQL and Python, build demand forecasting models, create operational dashboards in Power BI, identify bottlenecks in pick-pack-ship workflows, and present optimization recommendations to operations leadership. Impact: reduce delivery times and cut logistics costs.',
    'SQL, Python, Data Analysis, Power BI, Microsoft Excel, Inventory Management, Pandas, statistical methods, business acumen',
    'Haifa',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '25 days')::date
),
(
    'bb000000-0001-4000-8000-000000000042'::uuid,
    'ca000000-0001-4000-8000-000000000009'::uuid,
    NULL,
    'Route Optimization & ML Intern',
    'Build and improve our vehicle routing optimization engine. You will implement variants of the Vehicle Routing Problem (VRP) using OR-Tools and custom heuristics, train ML models to predict delivery time windows, integrate real-time traffic data, and benchmark algorithm performance against historical routes. Backend: Python with FastAPI, PostGIS for geospatial queries.',
    'Python, Algorithms, Machine Learning, SQL, GIS, Route Optimization, Data Structures, Git, Linux, mathematical optimization',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '29 days')::date
),
(
    'bb000000-0001-4000-8000-000000000043'::uuid,
    'ca000000-0001-4000-8000-000000000009'::uuid,
    NULL,
    'Warehouse Management Systems (WMS) Intern',
    'Help develop and maintain our custom WMS handling 50K+ SKUs across 8 fulfillment centers. You will build inventory tracking features in React, implement barcode/RFID scanning integrations, design database schemas for multi-warehouse stock levels, write APIs for pick-list generation, and create real-time stock movement dashboards.',
    'React, JavaScript, Node.js, SQL, PostgreSQL, REST APIs, Git, Inventory Management, Warehouse Management, Agile',
    'Haifa',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '20 days')::date
),
(
    'bb000000-0001-4000-8000-000000000044'::uuid,
    'ca000000-0001-4000-8000-000000000009'::uuid,
    NULL,
    'Fleet IoT & Tracking Platform Intern',
    'Build real-time fleet tracking features for our 200+ vehicle network. You will process GPS telemetry streams with Kafka, build geofencing alerts, implement driver behavior scoring algorithms, create map-based dashboards with React and Mapbox, and design PostgreSQL schemas for time-series location data. Understanding of MQTT/IoT protocols is a plus.',
    'JavaScript, React, Node.js, Kafka, PostgreSQL, Git, Docker, GIS, REST APIs, real-time systems',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '33 days')::date
),
(
    'bb000000-0001-4000-8000-000000000045'::uuid,
    'ca000000-0001-4000-8000-000000000009'::uuid,
    NULL,
    'Procurement & Vendor Analytics Intern',
    'Analyze vendor performance data and support strategic procurement decisions. You will build spend analysis reports, create supplier scorecards, automate purchase order workflows, forecast material requirements using time-series methods, and negotiate with vendors using data-backed insights. Tools: Excel, Python, Power BI, and our internal ERP system.',
    'Microsoft Excel, Procurement, Data Analysis, Python, Power BI, Report Writing, Financial Modeling, communication, negotiation, business analysis',
    'Haifa',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '26 days')::date
),

-- ─── Arabesque Media (5 internships) ────────────────────────────────────────
(
    'bb000000-0001-4000-8000-000000000046'::uuid,
    'ca000000-0001-4000-8000-000000000010'::uuid,
    NULL,
    'Streaming Infrastructure Intern (Backend)',
    'Maintain and improve our video streaming platform serving 100K+ concurrent viewers during live events. You will work with HLS/DASH transcoding pipelines, implement CDN cache invalidation, build admin APIs in Node.js for content management, monitor system health with Prometheus/Grafana, and handle DRM integration. AWS MediaLive and CloudFront experience valued.',
    'Node.js, AWS, Docker, Linux, REST APIs, Git, Python, PostgreSQL, CI/CD, streaming protocols',
    'Ramallah',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '22 days')::date
),
(
    'bb000000-0001-4000-8000-000000000047'::uuid,
    'ca000000-0001-4000-8000-000000000010'::uuid,
    NULL,
    'Audience Analytics & Growth Intern',
    'Drive audience growth through data analysis and experimentation. You will analyze viewership patterns using SQL and Google Analytics, build subscriber segmentation models, design and run A/B tests on content thumbnails and headlines, create automated newsletter campaigns, and produce weekly analytics reports for editorial leadership.',
    'SQL, Google Analytics, Data Analysis, Python, Content Writing, SEO, Microsoft Excel, Report Writing, statistical methods, communication',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '19 days')::date
),
(
    'bb000000-0001-4000-8000-000000000048'::uuid,
    'ca000000-0001-4000-8000-000000000010'::uuid,
    NULL,
    'Podcast & Audio Production Intern',
    'Produce and edit 3 weekly podcast series covering tech, culture, and politics. You will handle recording sessions, edit audio in Adobe Audition, write show notes and episode descriptions, manage RSS feeds and distribution to Apple/Spotify/Google, create social media clips, coordinate guest bookings, and track download analytics.',
    'Content Writing, Social Media, Communication, Video Editing, creativity, time management, audio production, storytelling',
    'Bethlehem',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '14 days')::date
),
(
    'bb000000-0001-4000-8000-000000000049'::uuid,
    'ca000000-0001-4000-8000-000000000010'::uuid,
    NULL,
    'CMS & Web Development Intern',
    'Build and maintain our newsroom website and content management system. You will develop React components for article pages, implement search with Elasticsearch, build editorial workflow features, optimize SEO with structured data markup, integrate analytics tracking, and handle deployment pipelines. The site gets 2M+ page views/month.',
    'React, JavaScript, TypeScript, HTML, CSS, Git, SEO, Elasticsearch, Node.js, REST APIs',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '21 days')::date
),
(
    'bb000000-0001-4000-8000-000000000050'::uuid,
    'ca000000-0001-4000-8000-000000000010'::uuid,
    NULL,
    'Documentary Research & Data Journalism Intern',
    'Support investigative documentary projects with open-source research and data analysis. You will scrape and clean public datasets using Python, create data visualizations with D3.js and Observable, fact-check claims using multiple sources, write research briefs for producers, and assist with Freedom of Information requests. Combines journalism ethics with technical data skills.',
    'Python, Data Analysis, Report Writing, Research Methods, Communication, SQL, data visualization, critical thinking, investigative research',
    'Jerusalem',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '30 days')::date
)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- INTERNSHIP_SKILLS (link skills to each internship)
-- ===========================================================================

-- TechVista: Full-Stack Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000001'::uuid, id FROM skills WHERE name IN (
    'JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Git', 'Docker', 'REST APIs', 'CI/CD', 'Agile'
) ON CONFLICT DO NOTHING;

-- TechVista: DevOps Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000002'::uuid, id FROM skills WHERE name IN (
    'Linux', 'AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Git', 'Python'
) ON CONFLICT DO NOTHING;

-- TechVista: Python/FastAPI Backend Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000003'::uuid, id FROM skills WHERE name IN (
    'Python', 'FastAPI', 'SQL', 'PostgreSQL', 'Redis', 'Docker', 'Git', 'REST APIs', 'Software Testing', 'Linux'
) ON CONFLICT DO NOTHING;

-- TechVista: Frontend Performance Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000004'::uuid, id FROM skills WHERE name IN (
    'React', 'TypeScript', 'HTML', 'CSS', 'JavaScript', 'Git', 'Agile', 'Figma'
) ON CONFLICT DO NOTHING;

-- TechVista: React Native Mobile Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000005'::uuid, id FROM skills WHERE name IN (
    'React Native', 'TypeScript', 'JavaScript', 'Git', 'REST APIs', 'Mobile Development', 'GraphQL'
) ON CONFLICT DO NOTHING;

-- GreenLeaf: Data Science Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000006'::uuid, id FROM skills WHERE name IN (
    'Python', 'Pandas', 'NumPy', 'Scikit-learn', 'Data Analysis', 'SQL', 'GIS', 'Machine Learning'
) ON CONFLICT DO NOTHING;

-- GreenLeaf: GIS Analyst Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000007'::uuid, id FROM skills WHERE name IN (
    'GIS', 'Remote Sensing', 'Python', 'Environmental Impact Assessment', 'Report Writing'
) ON CONFLICT DO NOTHING;

-- GreenLeaf: ML Satellite Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000008'::uuid, id FROM skills WHERE name IN (
    'Python', 'TensorFlow', 'PyTorch', 'Deep Learning', 'Computer Vision', 'Docker', 'Linux', 'Git', 'NumPy'
) ON CONFLICT DO NOTHING;

-- GreenLeaf: IoT Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000009'::uuid, id FROM skills WHERE name IN (
    'C++', 'Linux', 'Python', 'Node.js', 'Git'
) ON CONFLICT DO NOTHING;

-- GreenLeaf: Environmental Data Platform Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000010'::uuid, id FROM skills WHERE name IN (
    'Python', 'FastAPI', 'PostgreSQL', 'SQL', 'Docker', 'Redis', 'Git', 'REST APIs', 'Linux'
) ON CONFLICT DO NOTHING;

-- MediBridge: Health Informatics Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000011'::uuid, id FROM skills WHERE name IN (
    'React', 'TypeScript', 'Node.js', 'SQL', 'PostgreSQL', 'REST APIs', 'Git', 'HIPAA Compliance', 'Agile'
) ON CONFLICT DO NOTHING;

-- MediBridge: Clinical Data Analyst
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000012'::uuid, id FROM skills WHERE name IN (
    'SQL', 'Python', 'Data Analysis', 'Power BI', 'Tableau', 'Report Writing', 'Clinical Documentation', 'HIPAA Compliance'
) ON CONFLICT DO NOTHING;

-- MediBridge: Medical Imaging AI
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000013'::uuid, id FROM skills WHERE name IN (
    'Python', 'PyTorch', 'Deep Learning', 'Computer Vision', 'Medical Imaging', 'Linux', 'Git'
) ON CONFLICT DO NOTHING;

-- MediBridge: Telemedicine Platform
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000014'::uuid, id FROM skills WHERE name IN (
    'React', 'Node.js', 'TypeScript', 'PostgreSQL', 'REST APIs', 'Git', 'Docker', 'Agile'
) ON CONFLICT DO NOTHING;

-- MediBridge: Bioinformatics
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000015'::uuid, id FROM skills WHERE name IN (
    'Python', 'Bioinformatics', 'Linux', 'Docker', 'Git', 'Data Analysis', 'SQL'
) ON CONFLICT DO NOTHING;

-- FinEdge: Quant Trading
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000016'::uuid, id FROM skills WHERE name IN (
    'C++', 'Python', 'SQL', 'Algorithms', 'Data Structures', 'Linux', 'Git', 'Kafka'
) ON CONFLICT DO NOTHING;

-- FinEdge: Go/Kafka Backend
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000017'::uuid, id FROM skills WHERE name IN (
    'Go', 'SQL', 'PostgreSQL', 'Kafka', 'Docker', 'Kubernetes', 'Git', 'REST APIs', 'Linux'
) ON CONFLICT DO NOTHING;

-- FinEdge: Flutter Mobile Banking
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000018'::uuid, id FROM skills WHERE name IN (
    'Flutter', 'Mobile Development', 'REST APIs', 'Git', 'UI/UX Design', 'Agile', 'GraphQL'
) ON CONFLICT DO NOTHING;

-- FinEdge: Risk ML
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000019'::uuid, id FROM skills WHERE name IN (
    'Python', 'Machine Learning', 'Scikit-learn', 'SQL', 'Data Analysis', 'Pandas', 'NumPy', 'Docker', 'Git'
) ON CONFLICT DO NOTHING;

-- FinEdge: Blockchain
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000020'::uuid, id FROM skills WHERE name IN (
    'JavaScript', 'React', 'Blockchain', 'Git', 'Software Testing', 'Algorithms', 'SQL'
) ON CONFLICT DO NOTHING;

-- CreativeMinds: Digital Marketing
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000021'::uuid, id FROM skills WHERE name IN (
    'SEO', 'Content Writing', 'Social Media', 'Google Analytics', 'Market Research', 'Communication'
) ON CONFLICT DO NOTHING;

-- CreativeMinds: UI/UX Design
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000022'::uuid, id FROM skills WHERE name IN (
    'Figma', 'UI/UX Design', 'Adobe Illustrator', 'Adobe Photoshop', 'Branding', 'Communication'
) ON CONFLICT DO NOTHING;

-- CreativeMinds: Video Production
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000023'::uuid, id FROM skills WHERE name IN (
    'Video Editing', 'After Effects', 'Adobe Photoshop', 'Social Media', 'Content Writing'
) ON CONFLICT DO NOTHING;

-- CreativeMinds: Web Dev (WordPress)
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000024'::uuid, id FROM skills WHERE name IN (
    'HTML', 'CSS', 'JavaScript', 'PHP', 'SEO', 'Git', 'Google Analytics'
) ON CONFLICT DO NOTHING;

-- CreativeMinds: Brand Strategy
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000025'::uuid, id FROM skills WHERE name IN (
    'Market Research', 'Branding', 'Content Writing', 'Communication', 'Report Writing', 'Public Speaking', 'Google Analytics'
) ON CONFLICT DO NOTHING;

-- BuildRight: Structural Engineering
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000026'::uuid, id FROM skills WHERE name IN (
    'Structural Analysis', 'AutoCAD', 'Revit', 'ETABS', 'Site Supervision', 'Report Writing', 'MATLAB'
) ON CONFLICT DO NOTHING;

-- BuildRight: Transportation
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000027'::uuid, id FROM skills WHERE name IN (
    'AutoCAD', 'GIS', 'Report Writing', 'Site Supervision', 'Environmental Impact Assessment', 'Microsoft Excel', 'Primavera P6'
) ON CONFLICT DO NOTHING;

-- BuildRight: BIM Coordinator
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000028'::uuid, id FROM skills WHERE name IN (
    'Revit', 'AutoCAD', 'Project Management', 'Primavera P6', 'Report Writing', 'Communication'
) ON CONFLICT DO NOTHING;

-- BuildRight: Project Controls
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000029'::uuid, id FROM skills WHERE name IN (
    'Microsoft Excel', 'Primavera P6', 'Project Management', 'Report Writing', 'Power BI', 'Financial Modeling', 'Communication'
) ON CONFLICT DO NOTHING;

-- BuildRight: Green Building
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000030'::uuid, id FROM skills WHERE name IN (
    'Environmental Impact Assessment', 'MATLAB', 'AutoCAD', 'Report Writing', 'Research Methods', 'Microsoft Excel'
) ON CONFLICT DO NOTHING;

-- EduSphere: Frontend Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000031'::uuid, id FROM skills WHERE name IN (
    'React', 'Next.js', 'TypeScript', 'HTML', 'CSS', 'Git', 'Agile', 'JavaScript', 'REST APIs'
) ON CONFLICT DO NOTHING;

-- EduSphere: Adaptive ML Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000032'::uuid, id FROM skills WHERE name IN (
    'Python', 'Machine Learning', 'Pandas', 'NumPy', 'SQL', 'Data Analysis', 'Scikit-learn', 'Git'
) ON CONFLICT DO NOTHING;

-- EduSphere: Backend Infra Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000033'::uuid, id FROM skills WHERE name IN (
    'Node.js', 'PostgreSQL', 'SQL', 'Redis', 'Docker', 'Kubernetes', 'Git', 'Linux', 'REST APIs'
) ON CONFLICT DO NOTHING;

-- EduSphere: Instructional Design
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000034'::uuid, id FROM skills WHERE name IN (
    'Curriculum Design', 'Teaching', 'Content Writing', 'Communication', 'Research Methods'
) ON CONFLICT DO NOTHING;

-- EduSphere: Analytics Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000035'::uuid, id FROM skills WHERE name IN (
    'SQL', 'Python', 'Data Analysis', 'Tableau', 'PostgreSQL', 'Git', 'Docker', 'Linux', 'Pandas'
) ON CONFLICT DO NOTHING;

-- CyberFort: Pen Testing
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000036'::uuid, id FROM skills WHERE name IN (
    'Cybersecurity', 'Python', 'Linux', 'Software Testing', 'Algorithms', 'Report Writing'
) ON CONFLICT DO NOTHING;

-- CyberFort: SOC Analyst
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000037'::uuid, id FROM skills WHERE name IN (
    'Cybersecurity', 'Linux', 'Elasticsearch', 'Python', 'Report Writing', 'Data Analysis'
) ON CONFLICT DO NOTHING;

-- CyberFort: DevSecOps
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000038'::uuid, id FROM skills WHERE name IN (
    'Python', 'CI/CD', 'Docker', 'Linux', 'Git', 'Cybersecurity', 'Terraform', 'REST APIs', 'Kubernetes'
) ON CONFLICT DO NOTHING;

-- CyberFort: AppSec Research
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000039'::uuid, id FROM skills WHERE name IN (
    'JavaScript', 'Node.js', 'Python', 'Cybersecurity', 'Software Testing', 'Git', 'Linux', 'Algorithms'
) ON CONFLICT DO NOTHING;

-- CyberFort: Cloud Security
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000040'::uuid, id FROM skills WHERE name IN (
    'AWS', 'Azure', 'Terraform', 'Linux', 'Cybersecurity', 'Report Writing', 'Python', 'Git'
) ON CONFLICT DO NOTHING;

-- LogiFlow: Supply Chain Analyst
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000041'::uuid, id FROM skills WHERE name IN (
    'SQL', 'Python', 'Data Analysis', 'Power BI', 'Microsoft Excel', 'Inventory Management', 'Pandas'
) ON CONFLICT DO NOTHING;

-- LogiFlow: Route Optimization
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000042'::uuid, id FROM skills WHERE name IN (
    'Python', 'Algorithms', 'Machine Learning', 'SQL', 'GIS', 'Route Optimization', 'Data Structures', 'Git', 'Linux'
) ON CONFLICT DO NOTHING;

-- LogiFlow: WMS Intern
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000043'::uuid, id FROM skills WHERE name IN (
    'React', 'JavaScript', 'Node.js', 'SQL', 'PostgreSQL', 'REST APIs', 'Git', 'Inventory Management', 'Agile'
) ON CONFLICT DO NOTHING;

-- LogiFlow: Fleet IoT
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000044'::uuid, id FROM skills WHERE name IN (
    'JavaScript', 'React', 'Node.js', 'Kafka', 'PostgreSQL', 'Git', 'Docker', 'GIS', 'REST APIs'
) ON CONFLICT DO NOTHING;

-- LogiFlow: Procurement Analytics
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000045'::uuid, id FROM skills WHERE name IN (
    'Microsoft Excel', 'Procurement', 'Data Analysis', 'Python', 'Power BI', 'Report Writing', 'Financial Modeling'
) ON CONFLICT DO NOTHING;

-- Arabesque: Streaming Backend
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000046'::uuid, id FROM skills WHERE name IN (
    'Node.js', 'AWS', 'Docker', 'Linux', 'REST APIs', 'Git', 'Python', 'PostgreSQL', 'CI/CD'
) ON CONFLICT DO NOTHING;

-- Arabesque: Audience Analytics
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000047'::uuid, id FROM skills WHERE name IN (
    'SQL', 'Google Analytics', 'Data Analysis', 'Python', 'Content Writing', 'SEO', 'Microsoft Excel', 'Report Writing'
) ON CONFLICT DO NOTHING;

-- Arabesque: Podcast Production
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000048'::uuid, id FROM skills WHERE name IN (
    'Content Writing', 'Social Media', 'Communication', 'Video Editing'
) ON CONFLICT DO NOTHING;

-- Arabesque: CMS Web Dev
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000049'::uuid, id FROM skills WHERE name IN (
    'React', 'JavaScript', 'TypeScript', 'HTML', 'CSS', 'Git', 'SEO', 'Elasticsearch', 'Node.js', 'REST APIs'
) ON CONFLICT DO NOTHING;

-- Arabesque: Data Journalism
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'bb000000-0001-4000-8000-000000000050'::uuid, id FROM skills WHERE name IN (
    'Python', 'Data Analysis', 'Report Writing', 'Research Methods', 'Communication', 'SQL'
) ON CONFLICT DO NOTHING;

COMMIT;
