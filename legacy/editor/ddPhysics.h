// ddPhysics.h

// By Daniel Downes





// Modified 17/02/2004

// Started  17/02/2004





class ddPysBoundBox2
{

public:

	float m_fBox[2][2];		// where the first eliment selects the axis and 2nd select lower (0) or higher (1) limit

	bool IntersectBox( ddPysBoundBox2 bb3Chk);

	void Translate(float x, float y);

};

bool ddPysBoundBox2::IntersectBox( ddPysBoundBox2 bb3Chk)
{

	bool bIntersect = true;

	// Intersection on the X axis
	for(int n = 0; n < 2; n++)
	{
	
		// Intersection on this axis?
		if( m_fBox[n][0] <= bb3Chk.m_fBox[n][0] && m_fBox[n][1] >= bb3Chk.m_fBox[n][0] || m_fBox[n][0] <= bb3Chk.m_fBox[n][1] && m_fBox[n][1] >= bb3Chk.m_fBox[n][1] ||
		  bb3Chk.m_fBox[n][0] <= m_fBox[n][0] && bb3Chk.m_fBox[n][1] >= m_fBox[n][0] || bb3Chk.m_fBox[n][0] <= m_fBox[n][1] && bb3Chk.m_fBox[n][1] >= m_fBox[n][1] )
		{}
		else
			bIntersect = false;
	}

	return bIntersect;
}

void ddPysBoundBox2::Translate(float x, float y)
{
	m_fBox[0][0] =+ x;
	m_fBox[0][1] =+ x;
	m_fBox[1][0] =+ y; 
	m_fBox[1][1] =+ y;
}


class ddPysBoundBox3
{

public:

	float m_fBox[3][2];		// where the first eliment selects the axis and 2nd select lower (0) or higher (1) limit

	bool IntersectBox( ddPysBoundBox3 bb3Chk);

	void Translate(float x, float y, float z);
	void m_Scale(float x, float y, float z);

};

bool ddPysBoundBox3::IntersectBox( ddPysBoundBox3 bb3Chk)
{

	bool bIntersect = true;

	// Intersection on the X axis
	for(int n = 0; n < 3; n++)
	{
	
		// Intersection on this axis?
		if( m_fBox[n][0] <= bb3Chk.m_fBox[n][0] && m_fBox[n][1] >= bb3Chk.m_fBox[n][0] || m_fBox[n][0] <= bb3Chk.m_fBox[n][1] && m_fBox[n][1] >= bb3Chk.m_fBox[n][1] ||
		  bb3Chk.m_fBox[n][0] <= m_fBox[n][0] && bb3Chk.m_fBox[n][1] >= m_fBox[n][0] || bb3Chk.m_fBox[n][0] <= m_fBox[n][1] && bb3Chk.m_fBox[n][1] >= m_fBox[n][1] )
		{}
		else
			bIntersect = false;
	}

	return bIntersect;
}

void ddPysBoundBox3::Translate(float x, float y, float z)
{
// Note: this is a *POST-translation* !! you need to translate back to origon before adding another translation!!
	m_fBox[0][0] += x;
	m_fBox[0][1] += x;
	m_fBox[1][0] += y; 
	m_fBox[1][1] += y;
	m_fBox[2][0] += z; 
	m_fBox[2][1] += z;
}

void ddPysBoundBox3::m_Scale(float x, float y, float z)
{
	m_fBox[0][0] = m_fBox[0][0] * x;
	m_fBox[0][1] = m_fBox[0][1] * x;
	m_fBox[1][0] = m_fBox[1][0] * y; 
	m_fBox[1][1] = m_fBox[1][1] * y;
	m_fBox[2][0] = m_fBox[2][0] * z; 
	m_fBox[2][1] = m_fBox[2][1] * z;
}









// Unfinished

class ddPysVelocity3

{

public:



	// Velocity

	float m_vx;

	float m_vy;

	float m_vz;



	// Gravity

	float m_gx;

	float m_gy;

	float m_gz;



	// Position

	float m_x;

	float m_y;

	float m_z;



	void Update(float fTime);

	ddPysVelocity3();

};


ddPysVelocity3::ddPysVelocity3()
{

	 m_vx = m_vy = m_vz = m_gx = m_gy = m_gz = m_x = m_y = m_z = 0.0f;
}

void ddPysVelocity3::Update(float fTime)

{

	// Add gravity to velocity

	m_vx += m_gx * 0.5f; //* fTime;

	m_vy += m_gy * 0.5f; //* fTime;

	m_vz += m_gz * 0.5f; // * fTime;



	// Update position by appling velocity

	m_x += m_vx;

	m_y += m_vy; 

	m_z += m_vz;

}