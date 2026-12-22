export type CampusReference = {
  campus: string;
  title: string;
  url: string;
  name: string;
  detail: string;
  source: string;
};
export const references: CampusReference[] = [];

references.push({
  campus: "Agartala",
  title: "MSc alumni list",
  url: "https://nita.ac.in/uploaded_files/Alumni_MSc.pdf#page=1",
  name: "Swapan Bhaumik",
  detail: "Mechanical engineering · 1987",
  source: "https://www.nita.ac.in/News/Invitation_Alumnimeet2026.pdf#page=1",
});

references.push({
  campus: "Allahabad (MNNIT)",
  title: "Alumni directory",
  url: "https://alumni.mnnit.ac.in/dir/",
  name: "Vijay Wadhawan",
  detail: "Electronics and communication · 1996",
  source:
    "https://alumni.mnnit.ac.in/newsroom/news/MNNIT-Alumni-Association-MAA-welcomed-Er-Vijay-Wadhawan-our-illustrious-alumnus-of-BE-1996-batch-ECE-South-Asia-Business-Head-of-Panasonic.dz",
});

references.push({
  campus: "Andhra Pradesh",
  title: "Alumni directory",
  url: "https://alumni.nitandhra.ac.in/dir.dz",
  name: "Aditya Anand",
  detail: "Metallurgical and materials engineering · 2021",
  source:
    "https://alumni.nitandhra.ac.in/newsroom/news/Alumni-Achievement-Spotlight",
});
