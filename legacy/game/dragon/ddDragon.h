
//-----------------------------------------------------------------------------
// ddDragon.h
// By Daniel Downes


class ddDragon
{
	public :
		ddDragon();		// Constructor.
		~ddDragon();	// Destructor.	

		
		// Functions...
		
		void Spawn(LPTSTR lpCurveFile, LPTSTR lpBaseDir);

		void Update();
		bool CheckIfDie(ddPysBoundBox3 *boundToCheck);

		void Render();

		
		// Atributes...

		float m_speed; 

		D3DXVECTOR3 vPos;

		int m_iHealth;		// -1 = Dead
							//  0 = Falling from sky
							// >0 = Alive

	private:
		ddCrvPath thePath;	// The path the dragon should follow
		ddPysBoundBox3 m_Bound;
		float m_time;
		int m_iCurCurve;
		ddPysVelocity3 m_Vel;		// Used when falling from 
		D3DXMATRIX m_FallRotMat;	//  sky (m_iHealth = 0)
		float m_oldTime;			//   "

};


// Constructor. Sets all pointers to null.

ddDragon::ddDragon()
{
	m_iHealth = -1;

	m_speed = 0.005f;

	// Set up the bounding box
	m_Bound.m_fBox[0][0] = -7.0f;
	m_Bound.m_fBox[0][1] = 7.0f;
	m_Bound.m_fBox[1][0] = -7.0f;
	m_Bound.m_fBox[1][1] = 7.0f;
	m_Bound.m_fBox[2][0] = -7.0f;
	m_Bound.m_fBox[2][1] = 7.0f;

	// Set the gravity
	m_Vel.m_gx = 0.0f;
	m_Vel.m_gy = -m_speed * 3.0f;
	m_Vel.m_gz = 0.0f;
}

// Destructor. Delete the resources.

ddDragon::~ddDragon()
{
}

void ddDragon::Update()
{
	// If already dead. do not update
	if(m_iHealth == -1)
		return;
	
	m_time += m_speed;

	if(m_iHealth > 0)
	{					// Flying
		if(m_time > 1.0f)
		{
			m_time = 0.00f;
		
			if( m_iCurCurve == thePath.listLength-1 )
				m_iCurCurve = 0;
			else
				m_iCurCurve++;	
		}
	}
	else
	{					// Falling from sky
		m_Vel.Update(m_time);
		m_Bound.Translate( vPos.x , vPos.y, vPos.z );
		if(g_TheCity.CheckHit(&m_Bound))
		{
			m_iHealth = -1;	// Dead and not falling
			m_oldTime = (m_time-m_oldTime) * 7.0f;
		}
		m_Bound.Translate( -vPos.x , -vPos.y, -vPos.z );
	}

}

bool ddDragon::CheckIfDie(ddPysBoundBox3 *boundToCheck)
{
// Will return true on first hit and then (while falling/dead) 
//  never return true

	bool bOut;
	D3DXVECTOR3 vTemp0;
	D3DXVECTOR3 vTemp1;

	// If already dead. do not check
	if(m_iHealth < 1)
		return false;

	m_Bound.Translate( vPos.x , vPos.y, vPos.z );
	bOut = boundToCheck->IntersectBox(m_Bound); 
	m_Bound.Translate( -vPos.x , -vPos.y, -vPos.z );

	if(bOut)
	{		

		m_soundObject.SetPosition(0,0,1); 
		m_soundObject.PlaySegment(7);   // dragon die sound
		m_TotDragon--;


		// Workout position
		thePath.selectN(m_iCurCurve);
		vTemp0 = thePath.curCurve->bezier.GetPoint(m_time);		
		
		m_Vel.m_x = vTemp0.x;
		m_Vel.m_y = vTemp0.y;
		m_Vel.m_z = vTemp0.z;

		// Workout velocity
		vTemp1 = thePath.curCurve->bezier.GetPoint(m_time + m_speed);
		m_Vel.m_vx = (vTemp1.x - vTemp0.x) * 1.6f;
		m_Vel.m_vy = (vTemp1.y - vTemp0.y) * 1.6f;
		m_Vel.m_vz = (vTemp1.z - vTemp0.z);


		// Make bounding box smaller (when the dragon crashes into somthing,
		//  at least it will be touching it
		m_Bound.m_fBox[0][0] = -1.0f;
		m_Bound.m_fBox[0][1] = 1.0f;
		m_Bound.m_fBox[1][0] = -1.0f;
		m_Bound.m_fBox[1][1] = 1.0f;
		m_Bound.m_fBox[2][0] = -1.0f;
		m_Bound.m_fBox[2][1] = 1.0f;


		m_iHealth = 0;
		//m_time = 0.0f;
		m_oldTime = m_time;
		
	}

	return bOut;

}

// Only call this inside a 'BeginScene' and 'EndScene' pair.
void ddDragon::Render()
{
	
	D3DXVECTOR3 vTemp0;
	D3DXVECTOR3 vTemp;
	D3DXVECTOR3 vTemp2;
	D3DXMATRIX TranslateMat;
	D3DXMATRIX RotMat;
	D3DXMATRIX ScaleMat;
	D3DXMATRIX OutMat;
	D3DXMATRIX RotMatAll;

	
	
	if(m_iHealth > 0)
	{					// Flying
		thePath.selectN(m_iCurCurve);
		vTemp0 = thePath.curCurve->bezier.GetPoint(m_time);
	}
	else
	{					// Falling
		vTemp0.x = m_Vel.m_x;
		vTemp0.y = m_Vel.m_y;
		vTemp0.z = m_Vel.m_z;
	}

	D3DXMatrixTranslation(&TranslateMat, vTemp0.x , vTemp0.y, vTemp0.z);
	vPos = vTemp0;


	if(m_iHealth > 0)
	{					// Flying
		if(thePath.listLength > 0)
		{
			if(m_time  > 1.0f - 0.1f)
			{
						
				if(m_iCurCurve != thePath.listLength-1)
					vTemp2 = thePath.curCurve->pnext->bezier.GetPoint( ( m_time + 0.1f) - 1.0f);
				else
				{
					thePath.selectN(0);
					vTemp2 = thePath.phead->bezier.GetPoint(( m_time + 0.1f) - 1.0f);
					thePath.selectN(m_iCurCurve);
				}				
			}
			else
			{
				vTemp2 = thePath.curCurve->bezier.GetPoint(m_time + 0.1f);
			}

			if(m_time > 1.0f - 0.05f )
			{
				if(m_iCurCurve != thePath.listLength-1)
					vTemp = thePath.curCurve->pnext->bezier.GetPoint( (m_time + 0.05f) - 1.0f);
				else
				{
					thePath.selectN(0);
					vTemp = thePath.phead->bezier.GetPoint( (m_time + 0.05f) - 1.0f);
					thePath.selectN(m_iCurCurve);
				}				
			}
			else
			{
				vTemp = thePath.curCurve->bezier.GetPoint(m_time + 0.05f);			
			}

			// ...We have 3 points on the curve list


			// Angle of Dragons y axis (yaw) rotation..
			double fX = (double)vTemp.x - vTemp0.x;
			double fY;
			double fZ = (double)vTemp.z - vTemp0.z;
			double fAng;
			if(fX>=0)
				fAng = (atan(-(fZ/fX)) + 3.14159);
			else
				fAng = -atan((fZ/fX));
			D3DXMatrixRotationY(&RotMatAll,((float)fAng) + 1.57f);		
			//D3DXMatrixMultiply(&OutMat, &RotMat, &TranslateMat);


			// Angle of x (pitch) rotation...
			fX = fabs(vTemp.x - vTemp0.x);
			fY = (vTemp.y - vTemp0.y);
			fZ = fabs(vTemp.z - vTemp0.z);
			//if(fY>=0)
				fAng = atan((fY/(fX+fZ)));
			//else
			//	fAng = atan((fY/(fX+fZ)));
			
			D3DXMatrixRotationX(&RotMat,(float)fAng); // + 1.57f);		
			D3DXMatrixMultiply(&RotMatAll, &RotMat, &RotMatAll);

			
			// Angle of z axis (roll) rotation...

			fX = vTemp.x - vTemp0.x;
			fZ = vTemp.z - vTemp0.z;
			fAng = atan((fZ/fX));

			fX = vTemp2.x - vTemp0.x;
			fZ = vTemp2.z - vTemp0.z;
			double fAng2 = atan((fZ/fX));

			fAng = fAng - fAng2;

			D3DXMatrixRotationZ(&RotMat,((float)fAng) * 10.0f);	// * Speed (greater speed = greater roll)			
			D3DXMatrixMultiply(&RotMatAll, &RotMat, &RotMatAll);
			D3DXMatrixMultiply(&OutMat, &RotMatAll, &TranslateMat);

			m_FallRotMat = RotMatAll;
		}
	}
	else
	{
		if(m_iHealth == 0)
		{
			D3DXMatrixRotationZ(&RotMat,((float)m_time-m_oldTime) * 7.0f);			
			D3DXMatrixMultiply(&OutMat, &m_FallRotMat, &TranslateMat);
			D3DXMatrixMultiply(&OutMat, &RotMat, &OutMat); 
		}
		else
		{
			D3DXMatrixRotationZ(&RotMat,((float)m_oldTime));
			D3DXMatrixMultiply(&OutMat, &m_FallRotMat, &TranslateMat);
			D3DXMatrixMultiply(&OutMat, &RotMat, &OutMat);
		}
	} 

	// Adjust dragon size
	D3DXMatrixScaling( &ScaleMat,0.03f,0.03f,0.03f);
	D3DXMatrixMultiply(&OutMat, &ScaleMat, &OutMat);

	// Move forward to give better flying effect
	D3DXMatrixTranslation(&TranslateMat, 0.0f, 0.0f, 3.0f);
	D3DXMatrixMultiply(&OutMat, &TranslateMat, &OutMat);


	m_pd3dDevice -> SetTransform(D3DTS_WORLD, &OutMat);

	g_DragonMesh.Render(m_pd3dDevice);
}

// This can currently only be called once per session
void ddDragon::Spawn(LPTSTR lpCurveFile, LPTSTR lpBaseDir)
{
	int n;
	int nLen;
		
	FILE* fp1;

	char sTemp[1000];

	strcpy(sTemp,lpBaseDir);
	strcat(sTemp,lpCurveFile);

	if((fp1 = fopen(sTemp,"rb")) == NULL)
	{
		// error
	}
	else
	{
						
		fread(&nLen, sizeof(int), 1, fp1);				

		thePath.head();
		for(n = 0; n < nLen;n++)
		{
			thePath.addTail();
			
			for(int cp = 0; cp < 4; cp++)
				fread(&thePath.curCurve->bezier.ContP[cp], sizeof(D3DXVECTOR3), 1, fp1);
			
		}	

		fclose(fp1);
	}
	m_iCurCurve = 0;

	m_iHealth = 100;
}