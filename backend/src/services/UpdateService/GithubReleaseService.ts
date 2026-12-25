import axios from "axios";
import { GITHUB_REPO } from "../../config/systemUpdate";

const TAG_FORMAT = /^v\d+\.\d+\.\d+$/;

const http = axios.create({
  baseURL: `https://api.github.com/repos/${GITHUB_REPO}`,
  timeout: 10000,
  headers: {
    Accept: "application/vnd.github+json",
    ...(process.env.GITHUB_TOKEN
      ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
      : {})
  }
});

const parts = (tag: string): number[] =>
  tag.slice(1).split(".").map(n => parseInt(n, 10) || 0);

// Tags de release (vX.Y.Z), da mais nova para a mais antiga.
export const listGithubTags = async (limit = 10): Promise<string[]> => {
  const { data } = await http.get("/tags", { params: { per_page: 100 } });
  return (data as { name: string }[])
    .map(t => t.name)
    .filter(name => TAG_FORMAT.test(name))
    .sort((a, b) => {
      const pa = parts(a);
      const pb = parts(b);
      for (let i = 0; i < 3; i++) {
        if (pa[i] !== pb[i]) return pb[i] - pa[i];
      }
      return 0;
    })
    .slice(0, limit);
};

// Mensagens dos commits entre a versao instalada e a nova.
export const listGithubChanges = async (
  fromTag: string,
  toTag: string
): Promise<string[]> => {
  try {
    const { data } = await http.get(`/compare/${fromTag}...${toTag}`);
    return (data.commits as { commit: { message: string } }[]).map(
      c => c.commit.message.split("\n")[0]
    );
  } catch {
    return [];
  }
};
