class cPlayer
{

  private:
	

  public:
	cPlayer();
	~cPlayer();


	// From line ~118
	float g_Velocity;  // spacecraft velocity 
	float g_Speed;     // spacecraft speed 
	float g_SpeedV;    // spacecraft thrust vertical direction 
	float g_SpeedH;    // spacecraft thrust horizontal direction  

	float g_sc_posX;   // lateral x axis position
	float g_sc_posY;   // lateral y axis position
	float g_sc_posZ;   // lateral z axis position

	///////////////



	ddPysBoundBox3 boundPlayer;

	int m_iHealth;		// -1 = Dead
						//  0 = Exploding
						// >0 = Alive


	float m_fHitTime;

	void Spawn();
	bool CheckIfDie();

	void Render();


};


cPlayer::cPlayer()
{
	g_Velocity = 0.0f;
	g_Speed = 0.0f;
	g_SpeedV = 0.0f;
	g_SpeedH = 0.0f;

	g_sc_posX = 0.0f;
	g_sc_posY = 0.0f;
	g_sc_posZ = 0.0f;


	// Player bounding box	
	boundPlayer.m_fBox[0][0] = -2.0f;
	boundPlayer.m_fBox[0][1] = 2.0f;
	boundPlayer.m_fBox[1][0] = -2.0f;
	boundPlayer.m_fBox[1][1] = 2.0f;
	boundPlayer.m_fBox[2][0] = -2.0f;
	boundPlayer.m_fBox[2][1] = 2.0f;


	Spawn();
}

cPlayer::~cPlayer()
{
}

void cPlayer::Spawn()
{
	m_iHealth = 100;
}

void cPlayer::Render()
{ 


}


bool cPlayer::CheckIfDie()
{
	bool bOut;

	// If already dead. do not check
	if(m_iHealth < 1)
		return false;

	boundPlayer.Translate( g_sc_posX , g_sc_posY, g_sc_posZ );
	bOut = g_TheCity.CheckHit(&boundPlayer); 
	boundPlayer.Translate( -g_sc_posX , -g_sc_posY, -g_sc_posZ );



	if( (m_iHealth > 0) && bOut && m_fHitTime <= 0)
	{
		// Decrement health
		m_iHealth -= 25;

		m_fHitTime = 1.0f;  // Give time to get out the bounding box before detecting again

		m_soundObject.SetPosition(0,0,-10); 
		m_soundObject.PlaySegment(8);   // collide sound
		g_Speed = -g_Speed;
	}
	else
	{
//		m_soundObject.SetPosition(0,0,1); 
		//m_soundObject.PlaySegment(8);   // collide sound

		if(m_fHitTime > 0.0f)
		{
			m_fHitTime -= 0.01f;
			g_Speed -= (g_Speed * 0.01f);
		}


	}

	return bOut;

//	if(!bOut)
//		m_iHealth = 0;
}