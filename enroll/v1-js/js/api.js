import { JUSO_KEY } from "./config.js";

const JUSO_URL = "https://business.juso.go.kr/addrlink/addrLinkApi.do";
export async function searchAddress(keyword) {
  const params = new URLSearchParams({
    confmKey: JUSO_KEY,
    currentPage: 1,
    countPerPage: 5,
    keyword: keyword,
    resultType: "json",
  });
  const response = await fetch(`${JUSO_URL}?${params}`);
  if (!response.ok) {
    throw new Error(`상태 코드 ${response.status}`);
  }
  const data = await response.json();
  const { common, juso } = data.results;
  if (common.errorCode !== "0") {
    throw new Error(common.errorMessage);
  }
  return juso;
}