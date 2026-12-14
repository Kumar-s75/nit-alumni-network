export function socialUrl(platform:'linkedin'|'github', input:string) {
  const patterns = {
    linkedin: /^https:\/\/(?:www\.)?linkedin\.com\/in\/[a-z0-9_-]+\/?$/i,
    github: /^https:\/\/github\.com\/[a-z0-9-]+\/?$/i
  }
  const value = input.trim()
  return patterns[platform]?.test(value) ? value : null
}
