/**
 * Map free-text / LLM skill tokens to canonical `skills.name` values (seed + internship_skills).
 * Keys: lowercase, dots removed, single spaces.
 */

/** @type {Record<string, string>} */
const ALIASES = {
  js: "JavaScript",
  javascript: "JavaScript",
  ecmascript: "JavaScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  reactjs: "React",
  react: "React",
  "react js": "React",
  "react native": "React Native",
  reactnative: "React Native",
  node: "Node.js",
  nodejs: "Node.js",
  express: "Node.js",
  git: "Git",
  github: "Git",
  sql: "SQL",
  mysql: "SQL",
  postgres: "PostgreSQL",
  postgresql: "PostgreSQL",
  psql: "PostgreSQL",
  mongo: "MongoDB",
  mongodb: "MongoDB",
  docker: "Docker",
  kubernetes: "Kubernetes",
  k8s: "Kubernetes",
  linux: "Linux",
  unix: "Linux",
  bash: "Linux",
  rest: "REST APIs",
  "rest api": "REST APIs",
  restful: "REST APIs",
  graphql: "GraphQL",
  aws: "AWS",
  azure: "Azure",
  java: "Java",
  spring: "Spring Boot",
  springboot: "Spring Boot",
  cpp: "C++",
  "c++": "C++",
  python: "Python",
  pandas: "Python",
  numpy: "Python",
  pytorch: "Deep Learning",
  tensorflow: "Deep Learning",
  ml: "Machine Learning",
  "machine learning": "Machine Learning",
  ai: "Machine Learning",
  nlp: "Machine Learning",
  "deep learning": "Deep Learning",
  "data analysis": "Data Analysis",
  html: "HTML",
  html5: "HTML",
  css: "CSS",
  css3: "CSS",
  agile: "Agile",
  scrum: "Agile",
  testing: "Software Testing",
  jest: "Software Testing",
  cypress: "Software Testing",
  cicd: "CI/CD",
  jenkins: "CI/CD",
  security: "Cybersecurity",
  infosec: "Cybersecurity",
  mobile: "Mobile Development",
  flutter: "Flutter",
  ios: "Mobile Development",
  android: "Mobile Development",
  algorithms: "Algorithms",
  dsa: "Algorithms",
  excel: "Excel",
  msexcel: "Microsoft Excel",
  seo: "SEO",
  autocad: "AutoCAD",
  gis: "GIS",
  "content writing": "Content Writing",
  "social media": "Social Media",
  "market research": "Market Research",
  "patient care": "Patient Care",
  "event planning": "Event Planning",
  "customer service": "Customer Service",
  "financial modeling": "Financial Modeling",
  accounting: "Accounting",
  procurement: "Procurement",
  "inventory management": "Inventory Management",
};

/**
 * @param {string} raw
 */
export function canonicalSkillName(raw) {
  const t = String(raw || "")
    .trim()
    .slice(0, 120);
  if (!t) return "";
  const key = t
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (ALIASES[key]) return ALIASES[key];
  const noSpace = key.replace(/ /g, "");
  if (ALIASES[noSpace]) return ALIASES[noSpace];
  return t.replace(/\s+/g, " ").trim();
}
