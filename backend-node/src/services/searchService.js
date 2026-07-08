/**
 * Search Engine Service - supports Bing, Baidu, Sogou and custom search APIs
 */
const axios = require("axios");

class SearchService {
  constructor() {
    this.bingApiKey = process.env.BING_API_KEY || "";
    this.serpApiKey = process.env.SERPAPI_KEY || "";
  }

  generateKeywords(query) {
    const keywords = [query.substring(0, 100)];
    const coMatch = query.match(/用人单位[：:]\s*([^\n]+)/);
    if (coMatch) {
      const co = coMatch[1].trim();
      keywords.push(co + " 企业介绍");
      keywords.push(co + " 主营业务");
      const posMatch = query.match(/^([^\n\d]+)/);
      if (posMatch) keywords.push(co + " " + posMatch[1].trim().substring(0, 20) + " 薪资");
    }
    return [...new Set(keywords.filter(k => k.length > 4))];
  }

  async searchWithRetry(query, methodName, retries = 2) {
    for (let i = 0; i <= retries; i++) {
      try {
        const results = await this[methodName](query);
        if (results && results.length > 0) return results;
      } catch (e) {
        console.error(methodName + " attempt "+(i+1)+"/"+(retries+1)+":", e.message);
        if (i < retries) await new Promise(r => setTimeout(r, 1000));
      }
    }
    return [];
  }

  async search(query, engine, group, customSearchUrl, customApiKey) {
    engine = engine || "bing_cn";
    const keywords = this.generateKeywords(query);
    let allResults = [];

    // Priority: custom API first if configured
    if (customSearchUrl && customApiKey) {
      try {
        const result = await this.searchCustomApi(query, customSearchUrl, customApiKey);
        if (result && result.length > 0) {
          console.log("[Search] Custom API:", result.length, "results");
          return result.slice(0, 10);
        }
      } catch(e) {
        console.log("[Search] Custom API failed:", e.message);
      }
    }

    for (const kw of keywords) {
      if (allResults.length >= 5) break;
      try {
        let r = [];
        if (engine === "bing_cn") r = await this.searchWithRetry(kw, "searchBingCn");
        else if (engine === "baidu") r = await this.searchWithRetry(kw, "searchBaidu");
        else if (engine === "sogou") r = await this.searchWithRetry(kw, "searchSogou");
        else r = await this.searchWithRetry(kw, "searchBingCn");
        allResults = allResults.concat(r);
      } catch(e) {}
    }

    if (allResults.length === 0) console.log("[Search] No results for:", query.substring(0, 50));
    const seen = new Set();
    return allResults.filter(r => {
      const k = r.url || r.title;
      if (seen.has(k)) return false; seen.add(k); return true;
    }).slice(0, 10);
  }

  /** Custom Search API - supports Google CSE, Bing, SerpAPI formats */
  async searchCustomApi(query, apiUrl, apiKey) {
    try {
      const separator = apiUrl.includes("?") ? "&" : "?";
      const url = apiUrl + separator + "q=" + encodeURIComponent(query) + "&count=10";
      const response = await axios.get(url, {
        headers: {
          "Authorization": "Bearer " + apiKey,
          "Ocp-Apim-Subscription-Key": apiKey,
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
        timeout: 10000,
      });
      const data = response.data || {};
      let results = [];
      if (data.items) results = data.items;
      else if (data.webPages?.value) results = data.webPages.value;
      else if (data.organic_results) results = data.organic_results;
      else if (data.results) results = data.results;
      return results.map(r => ({
        title: r.title || r.name || "",
        url: r.link || r.url || "",
        snippet: r.snippet || r.description || "",
        source: "custom_api",
      })).filter(r => r.title);
    } catch (e) {
      console.error("[CustomSearch] Error:", e.message);
      return [];
    }
  }

  async searchBingCn(query) {
    const res = await axios.get("https://cn.bing.com/search", {
      params: { q: query, count: 10, mkt: "zh-CN" },
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36", "Accept-Language": "zh-CN,zh;q=0.9" },
      timeout: 10000,
    });
    return this.parseBingHtml(res.data);
  }

  parseBingHtml(html) {
    const results = [];
    const patterns = [
      /<li class="b_algo">([\s\S]*?)<\/li>/g,
      /<h2>.*?<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/g,
    ];
    for (const p of patterns) {
      let m;
      while ((m = p.exec(html)) !== null) {
        const title = (m[2] || "").replace(/<[^>]+>/g, "").trim();
        const url = m[1] || "";
        const snippet = (m[3] || "").replace(/<[^>]+>/g, "").trim();
        if (title && title.length > 2) results.push({ title, url, snippet, source: "bing_cn" });
      }
      if (results.length > 0) break;
    }
    if (results.length === 0) {
      const linkRe = /<a[^>]*href="(https?:[^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
      let m;
      while ((m = linkRe.exec(html)) !== null) {
        const t = m[2].replace(/<[^>]+>/g, "").trim();
        if (t && t.length > 5 && !t.includes("javascript")) results.push({ title: t, url: m[1], snippet: "", source: "bing_cn" });
      }
    }
    return results.slice(0, 10);
  }

  async searchBaidu(query) {
    const res = await axios.get("https://www.baidu.com/s", {
      params: { wd: query, ie: "utf-8" },
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
      timeout: 10000,
    });
    const results = [];
    const p = /<h3[^>]*>[\s\S]*?<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<div class="c-abstract">([\s\S]*?)<\/div>)?/g;
    let m;
    while ((m = p.exec(res.data)) !== null) {
      results.push({ title: m[2].replace(/<[^>]+>/g, ""), url: m[1], snippet: m[3] ? m[3].replace(/<[^>]+>/g, "") : "", source: "baidu" });
    }
    return results.slice(0, 10);
  }

  async searchSogou(query) {
    const res = await axios.get("https://www.sogou.com/web", {
      params: { query, ie: "utf8" },
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
      timeout: 10000,
    });
    const results = [];
    const p = /<h3[^>]*>[\s\S]*?<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
    let m;
    while ((m = p.exec(res.data)) !== null) {
      results.push({
        title: m[2].replace(/<[^>]+>/g, ""),
        url: m[1].startsWith("http") ? m[1] : "https://www.sogou.com" + m[1],
        snippet: "", source: "sogou",
      });
    }
    return results.slice(0, 10);
  }
}

module.exports = new SearchService();