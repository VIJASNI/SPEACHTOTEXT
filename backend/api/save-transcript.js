// api/save-transcript.js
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

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { title, text, language } = req.body;
    
    // For demo purposes - in production, use real MongoDB
    // const client = new MongoClient(process.env.MONGODB_URI);
    // await client.connect();
    
    // Simulate database save
    const mockId = Date.now();
    const mockTranscript = {
      id: mockId,
      title: title || 'Untitled',
      text: text,
      language: language || 'en-US',
      date: new Date().toISOString()
    };

    console.log('Saving transcript:', mockTranscript);

    return res.status(200).json({ 
      success: true, 
      id: mockId,
      transcript: mockTranscript,
      message: 'Transcript saved successfully'
    });
    
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
};