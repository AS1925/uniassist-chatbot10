import fs from 'fs';

async function fetchAndParse(url) {
  try {
    const res = await fetch(url);
    const data = await res.text();
    let matches = [];
    if (url.includes('fees')) {
      const feesRegex = /<td[^>]*>(.*?)<\/td>/gi;
      let match;
      while ((match = feesRegex.exec(data)) !== null) {
        matches.push(match[1].replace(/<[^>]+>/g, '').trim());
      }
    } else {
      const newsRegex = /<a href="[^"]*"(?: target="_blank")?>(.*?)<\/a>/gi;
      let match;
      while ((match = newsRegex.exec(data)) !== null) {
        let text = match[1].replace(/<[^>]+>/g, '').trim();
        if (text.length > 20 && (text.toLowerCase().includes('result') || text.toLowerCase().includes('tender') || text.toLowerCase().includes('admission') || text.toLowerCase().includes('circular') || text.toLowerCase().includes('exam') || text.toLowerCase().includes('fee'))) {
            matches.push(text);
        }
      }
    }
    return matches.filter(m => m.length > 0);
  } catch (err) {
    console.error(err);
    return [];
  }
}

async function run() {
  console.log("Fetching fees...");
  const fees = await fetchAndParse('https://www.periyaruniversity.ac.in/fees.php');
  console.log("FEES DATA:");
  console.log(fees.slice(0, 30));

  console.log("\nFetching news...");
  const news = await fetchAndParse('https://www.periyaruniversity.ac.in/');
  let uniqueNews = [...new Set(news)];
  console.log("NEWS DATA:");
  console.log(uniqueNews.slice(0, 20));
}

run();
