// api/get-transcripts.js
module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  // Handle OPTIONS request for CORS preflight
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    // Mock data for demo - replace with real database in production
    const mockTranscripts = [
      {
        id: 1,
        title: "Welcome Message",
        text: "Welcome to our speech to text converter application. This is a demo transcript from the database.",
        language: "en-US",
        date: new Date().toISOString()
      },
      {
        id: 2,
        title: "Demo Transcript",
        text: "This is a demonstration of how the speech to text functionality works. You can speak and see your words appear in real-time.",
        language: "en-US",
        date: new Date(Date.now() - 86400000).toISOString()
      }
    ];

    return res.status(200).json({ 
      success: true, 
      transcripts: mockTranscripts 
    });
    
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
};