

class ddTheCity
{

  private:

	// Bounding Boxes for the city; these are split into 3 sets
	//  to aid computation time -- a proper 'binary-tree' data structure would
	//  perhaps be better
	ddPysBoundBox3 theBounds[4][53];		// The bounding boxes
	int m_iTotBounds[4];					// Total number of bounding boxes (per set)
	int m_iBaseBound[4];			  		// The bounding box number which bounds the entire area
											//  of that set. (The base of a set)

	void LoadBoundingBoxes(float fScale);	// Loads 'all' of the bounding boxes

	float m_fScale;							// Scaling (unit form) of the city
	

  public:   

	void Init(float fScale);
	void Render();
	bool CheckHit(ddPysBoundBox3 *boundToCheck);	  
};

// Public

void ddTheCity::Init(float fScale)
{
	
	m_iBaseBound[0]=32;
	m_iBaseBound[1]=38;
	m_iBaseBound[2]=51;
	m_iBaseBound[3]=0;

	
	LoadBoundingBoxes(fScale);

	m_fScale = fScale;
}

void ddTheCity::Render()
{
	// Set the scale
	D3DXMATRIX ScaleMat;
	D3DXMATRIX TranslateMat;
	D3DXMATRIX OutMat;
	D3DXMatrixScaling(&ScaleMat, m_fScale, m_fScale, m_fScale);
	D3DXMatrixTranslation(&TranslateMat, -7.0f, -10.0f, 10.0f);
	D3DXMatrixMultiply(&OutMat,&ScaleMat,&TranslateMat);
	m_pd3dDevice -> SetTransform(D3DTS_WORLD, &OutMat);

/*
IDirect3DDevice9::SetSamplerState method. Set the value of the first parameter to the integer index number (0-7) 
of the texture for which you are selecting a texture filtering method. Pass D3DSAMP_MAGFILTER, D3DSAMP_MINFILTER, 
or D3DSAMP_MIPFILTER for the second parameter to set the magnification, minification, or mipmapping filter. Pass D3DTEXF_LINEAR in the third parameter.
  */

	m_pd3dDevice->SetSamplerState(0,D3DSAMP_MIPFILTER, D3DTEXF_LINEAR);  //D3DTEXF_ANISOTROPIC);

	g_CityMesh.Render(m_pd3dDevice);

}

bool ddTheCity::CheckHit(ddPysBoundBox3 *boundToCheck)  
{
	bool bOut = false;
	int iInSet = -1;

	
	// Check ground bounds
	if( boundToCheck->IntersectBox(theBounds[3][ m_iBaseBound[3] ]) == true )
	{
		for(int n = 1; n < m_iTotBounds[3]; n++)
		{			
			if( boundToCheck->IntersectBox(theBounds[3][n]) == true )
				return true;		// collision with ground
		}
	}

	// Check set bounds
	for(int iSet = 0; iSet < 3 && iInSet == -1; iSet++)
	{
		bOut = boundToCheck->IntersectBox(theBounds[iSet][ m_iBaseBound[iSet] ]);
		if(bOut == true)
			iInSet = iSet;
	}

	bOut = false;
	if(iInSet != -1)	// No need to check individual buldings of a set if
	{					//  not in the boundary of a set

		// This one bound needs to be checked no matter which set we are checking
		if ( boundToCheck->IntersectBox(theBounds[0][14]) )		// The longest bridge (spans all sets)
			return true;

		// Check the bounds in this set
		for(int n = 0; n < m_iTotBounds[iInSet] && bOut == false; n++)
		{
			if(n != m_iBaseBound[iInSet] )
				bOut = boundToCheck->IntersectBox(theBounds[iInSet][n]);
		}
	}

	return bOut;
}



// Private

void ddTheCity::LoadBoundingBoxes(float fScale)
{
	char* cFile[4] = { "city\\ryanBounds.dat","city\\midBounds.dat", "city\\flyThoughBounds.dat", "city\\otherBounds.dat" };
	FILE* fp;
	
	for(int iFile = 0; iFile < 4; iFile++)			
	{
				
 		if((fp = fopen(cFile[iFile],"rb")) == NULL)	
		{
			// error
		}
		else
		{

			fread( &m_iTotBounds[iFile],sizeof(int), 1, fp);

			for(int iN = 0; iN < m_iTotBounds[iFile]; iN++)	// For each bounding box
			{
				for(int iX = 0; iX < 3; iX++)		// For each axis
					for(int iY = 0; iY < 2; iY++)		// For each upper and lower limit of the box			
						fread(&theBounds[iFile][iN].m_fBox[iX][iY], sizeof(float), 1, fp);
						
			
				theBounds[iFile][iN].m_Scale(fScale,fScale,fScale);
			}		
						
			fclose( fp );
		}
	}
}

