




		struct CUSTOMVERTEX
		{
			float x, y, z;      // (x, y, z) position of the vertex.
			DWORD colour;       // The vertex color
		};

class ddLine
{


	private:
		CUSTOMVERTEX SetupVertexData( float x, float y, float z, DWORD colour);

	public:
		LPDIRECT3DVERTEXBUFFER9 pLineVB;	// Vertex buffer for the unit markers using LineList

		void Init();
		void Render();
		void SetPoint(int iV, float x, float y, float z, DWORD col);
		
		ddLine();
		~ddLine();
};


// A structure for the custom vertex type

// The structure of a vertex in our vertex buffer...
#define D3DFVF_CUSTOMVERTEX (D3DFVF_XYZ | D3DFVF_DIFFUSE)



ddLine::ddLine()
{
	pLineVB	= NULL;
}

ddLine::~ddLine()
{
	if (pLineVB != NULL)	pLineVB -> Release();
}


void ddLine::Init()
{
	g_pd3dDevice->CreateVertexBuffer(2 * sizeof(CUSTOMVERTEX), D3DUSAGE_WRITEONLY, D3DFVF_CUSTOMVERTEX, D3DPOOL_SYSTEMMEM, &pLineVB, NULL);

	// Create a pointer to the first vertex in the buffer & lock it, so nothing else can touch it while the values are being inserted.
	CUSTOMVERTEX* pVertices;
    //if (FAILED(
		pLineVB -> Lock(0, 0, (void**)&pVertices, 0);
	//	return E_FAIL;  // if the pointer to the vertex buffer could not be established.

	// Fill the vertex buffer with appropriate vertices to describe the lines of the 3D axes.
	// Initialise the vertices of the lines.
	pVertices[0] = SetupVertexData(  0.0f,  0.0f,  0.0f,  D3DCOLOR_XRGB( 255,   255,   0)); 
	pVertices[1] = SetupVertexData( 30.0f,  30.0f,  30.0f,  D3DCOLOR_XRGB( 255,   255,   255));

	// Unlock the vertex buffer...
	pLineVB -> Unlock();
}

// Render the UnitMarkers using LineList
void ddLine::Render()
{
	// Construct a world matrix to fix the unit markers position (0, 0, 0).
	D3DXMATRIX WorldMat;
	D3DXMatrixIdentity(&WorldMat);
	

	g_pd3dDevice -> SetRenderState(D3DRS_LIGHTING, FALSE);

	// Render the contents of the vertex buffer g_pUnitMarkersVB at the world origin.
	g_pd3dDevice -> SetTransform(D3DTS_WORLD, &WorldMat);
	g_pd3dDevice -> SetStreamSource(0, pLineVB, 0, sizeof(CUSTOMVERTEX));
	g_pd3dDevice -> SetFVF((D3DFVF_XYZ | D3DFVF_DIFFUSE));
	g_pd3dDevice -> DrawPrimitive(D3DPT_LINELIST, 0, 2);

	g_pd3dDevice -> SetRenderState(D3DRS_LIGHTING, TRUE);
}

void ddLine::SetPoint(int iV, float x, float y, float z, DWORD col)
{
	CUSTOMVERTEX* pVerts;
	pLineVB->Lock(0, 0, (void**)&pVerts, 0);

	pVerts[iV] = SetupVertexData( x,  y,  z,  col);

	pLineVB->Unlock();

}


// Set up a vertex attributes.
CUSTOMVERTEX ddLine::SetupVertexData( float x, float y, float z, DWORD colour)
{
	CUSTOMVERTEX pV;
	pV.x = x;
	pV.y = y;
	pV.z = z;
	pV.colour = colour;
	return pV;
}