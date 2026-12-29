const ApiEndpoint = process.env.EXTENDED_APIENDPOINT;
const ApiKey = process.env.EXTENDED_APIKEY;

// Without a security key on the bin, anyone who knows its URL can overwrite it.
export function storageHeaders() {
    const headers = { 'Content-Type': 'application/json', 'Api-key': ApiKey };
    if (process.env.EXTENDED_SECURITY_KEY) headers['Security-key'] = process.env.EXTENDED_SECURITY_KEY;
    return headers;
}

const defaultData = {
    projects: [],
    skills: [],
    resumeDocId: "",
    profile: "",
    githubHeatmapTheme: "ocean",
    experience: [],
};

export async function readData(nextOptions) {
    try {
        const response = await fetch(`${ApiEndpoint}`, {
            headers: storageHeaders(),
            next: nextOptions || {
                revalidate: 24 * 3600,
                tags: ['projects', 'skills', 'profile', 'resume', 'githubHeatmapTheme', 'experience']
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const textResponse = await response.text();
        let data = JSON.parse(textResponse);
        return {
            projects: data.projects || [],
            skills: data.skills || [],
            resumeDocId: data.resumeDocId || "",
            profile: data.profile || "",
            githubHeatmapTheme: data.githubHeatmapTheme || "ocean",
            experience: data.experience || [],
        };
    } catch (error) {
        console.error('Error reading data:', error.message);
        return defaultData;
    }
}

export async function writeData(updatedData) {
    try {
        await fetch(`${ApiEndpoint}`, {
            method: 'PUT',
            headers: storageHeaders(),
            body: JSON.stringify(updatedData)
        });
    } catch (err) {
        console.log("Error writing data:", err.message);
    }
}


