// Word banks and quotes for TypeMaster / VelocityType
const WORD_BANKS = {
    common: [
        "the", "be", "to", "of", "and", "a", "in", "that", "have", "i",
        "it", "for", "not", "on", "with", "he", "as", "you", "do", "at",
        "this", "but", "his", "by", "from", "they", "we", "say", "her", "she",
        "or", "an", "will", "my", "one", "all", "would", "there", "their", "what",
        "so", "up", "out", "if", "about", "who", "get", "which", "go", "me",
        "when", "make", "can", "like", "time", "no", "just", "him", "know", "take",
        "people", "into", "year", "your", "good", "some", "could", "them", "see", "other",
        "than", "then", "now", "look", "only", "come", "its", "over", "think", "also",
        "back", "after", "use", "two", "how", "our", "work", "first", "well", "way",
        "even", "new", "want", "because", "any", "these", "give", "day", "most", "us",
        "great", "between", "need", "large", "under", "might", "sound", "here", "around", "still",
        "water", "find", "world", "very", "still", "small", "number", "off", "always", "next",
        "right", "study", "mother", "father", "run", "place", "such", "keep", "point", "help",
        "where", "turn", "start", "show", "every", "near", "change", "play", "spell", "air",
        "away", "animal", "house", "point", "page", "letter", "answer", "found", "study", "still",
        "learn", "should", "america", "world", "high", "every", "near", "school", "never", "city",
        "father", "tree", "cross", "since", "hard", "start", "might", "story", "saw", "far",
        "sea", "draw", "left", "late", "run", "press", "close", "night", "real", "life",
        "few", "stop", "open", "seem", "together", "next", "white", "children", "begin", "got",
        "walk", "example", "ease", "paper", "group", "always", "music", "those", "both", "mark",
        "often", "letter", "until", "mile", "river", "car", "feet", "care", "second", "book",
        "carry", "took", "science", "eat", "room", "friend", "began", "idea", "fish", "mountain",
        "north", "once", "base", "hear", "horse", "cut", "sure", "watch", "color", "face",
        "wood", "main", "enough", "plain", "girl", "usual", "young", "ready", "above", "ever",
        "red", "list", "though", "feel", "talk", "bird", "soon", "body", "dog", "family",
        "direct", "pose", "leave", "song", "measure", "door", "product", "black", "short", "numeral",
        "class", "wind", "question", "happen", "complete", "ship", "area", "half", "rock", "order",
        "fire", "south", "problem", "piece", "told", "knew", "pass", "since", "top", "whole",
        "king", "space", "heard", "best", "hour", "better", "true", "during", "hundred", "five",
        "remember", "step", "early", "hold", "west", "ground", "interest", "reach", "fast", "verb",
        "sing", "listen", "six", "table", "travel", "less", "morning", "ten", "simple", "several"
    ],
    advanced: [
        "algorithm", "bandwidth", "complexity", "distributed", "equilibrium", "framework",
        "granularity", "heuristic", "immutable", "juxtapose", "kaleidoscope", "logarithmic",
        "microservice", "nanotechnology", "orchestration", "polymorphism", "quantum", "redundancy",
        "synchronous", "telemetry", "ubiquitous", "vulnerability", "wavelength", "xenon",
        "yield", "zenith", "paradigm", "concurrency", "optimization", "infrastructure",
        "resilience", "throughput", "encapsulation", "asynchronous", "scalability", "cryptography",
        "authentication", "authorization", "deterministic", "meticulous", "comprehensive", "eloquent"
    ],
    quotes: [
        {
            text: "The only way to do great work is to love what you do.",
            author: "Steve Jobs"
        },
        {
            text: "Stay hungry, stay foolish.",
            author: "Whole Earth Catalog"
        },
        {
            text: "It does not matter how slowly you go as long as you do not stop.",
            author: "Confucius"
        },
        {
            text: "Success is not final, failure is not fatal: it is the courage to continue that counts.",
            author: "Winston Churchill"
        },
        {
            text: "In the middle of difficulty lies opportunity.",
            author: "Albert Einstein"
        },
        {
            text: "Happiness depends upon ourselves.",
            author: "Aristotle"
        },
        {
            text: "Simplicity is the soul of efficiency.",
            author: "Austin Freeman"
        },
        {
            text: "First, solve the problem. Then, write the code.",
            author: "John Johnson"
        },
        {
            text: "Talk is cheap. Show me the code.",
            author: "Linus Torvalds"
        },
        {
            text: "Any fool can write code that a computer can understand. Good programmers write code that humans can understand.",
            author: "Martin Fowler"
        }
    ],
    code: [
        "const calculateSpeed = (chars, timeInSeconds) => Math.round((chars / 5) / (timeInSeconds / 60));",
        "function debounce(fn, delay) { let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); }; }",
        "const items = list.filter(item => item.isActive).map(item => item.value);",
        "async function fetchData(url) { const response = await fetch(url); return await response.json(); }",
        "export default function App() { const [count, setCount] = useState(0); return <button onClick={() => setCount(c => c + 1)}>{count}</button>; }"
    ]
};
