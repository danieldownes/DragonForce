
//-----------------------------------------------------------------------------
// Definition of a 'Mesh Class'.
// This encapsulates the data structures that represent a single mesh.



class MESHCLASS
{
	public :
		MESHCLASS();	// Constructor.
		~MESHCLASS();	// Destructor.

		HRESULT LoadMesh(LPDIRECT3DDEVICE9 Device, LPTSTR filename, LPTSTR baseDir);
		void Render(LPDIRECT3DDEVICE9 Device);
		
		LPD3DXMESH            Mesh;				// The mesh object
		D3DMATERIAL9		* MeshMaterials;	// Materials for the mesh
		LPDIRECT3DTEXTURE9  * MeshTextures;		// Textures for the mesh
		DWORD                 dwNumMaterials;	// Number of materials in the mesh
};




// Constructor. Sets all pointers to null.

MESHCLASS::MESHCLASS()
{
	Mesh = NULL;
	MeshMaterials = NULL;
	MeshTextures  = NULL;
	dwNumMaterials = 0;
}

// Destructor. Delete the resources.

MESHCLASS::~MESHCLASS()
{
    if (MeshMaterials != NULL) delete[] MeshMaterials;

    if (MeshTextures != NULL)
    {
        for (DWORD i = 0; i < dwNumMaterials; i++)
        {
            if(MeshTextures[i]) MeshTextures[i] -> Release();
        }
        delete[] MeshTextures;
    }

    if (Mesh != NULL) Mesh -> Release();
}

// Load a mesh into this object.

HRESULT MESHCLASS::LoadMesh(LPDIRECT3DDEVICE9 device, LPTSTR filename, LPTSTR baseDir)
{
    LPD3DXBUFFER pD3DXMtrlBuffer;

	char sTemp[1000];

	strcpy(sTemp,baseDir);
	strcat(sTemp,filename);

    // Load the mesh from the specified file
    if (FAILED(D3DXLoadMeshFromX(sTemp, D3DXMESH_SYSTEMMEM,
                                 device,
								 NULL, 
                                 &pD3DXMtrlBuffer,
								 NULL,
								 &dwNumMaterials, 
                                 &Mesh)))
    {
		MessageBox(NULL, "Cannot find X file", "Load Mesh", MB_OK);
        return E_FAIL;
    }

    // Extract the material properties and texture names from the pD3DXMtrlBuffer
    D3DXMATERIAL *d3dxMaterials = (D3DXMATERIAL*)pD3DXMtrlBuffer -> GetBufferPointer();
    // Create new textures and materials in memory.
	MeshMaterials = new D3DMATERIAL9[dwNumMaterials];
    MeshTextures  = new LPDIRECT3DTEXTURE9[dwNumMaterials];

    for (DWORD i = 0; i < dwNumMaterials; i++)
    {
        // Copy the material
        MeshMaterials[i] = d3dxMaterials[i].MatD3D;

        // Set the ambient color for the material (D3DX does not do this)
        MeshMaterials[i].Ambient = MeshMaterials[i].Diffuse;

        MeshTextures[i] = NULL;
        if (d3dxMaterials[i].pTextureFilename != NULL && 
          lstrlen(d3dxMaterials[i].pTextureFilename) > 0 )
        {

			strcpy(sTemp,baseDir);
			strcat(sTemp,d3dxMaterials[i].pTextureFilename);

            // Create the texture
            if (FAILED(D3DXCreateTextureFromFile(g_pd3dDevice, 
                                                 sTemp, 
                                                 &MeshTextures[i])))
            {
                {
                    MessageBox(NULL, "Cannot find texture map file", "Load Mesh", MB_OK);
                }
            }
        }
    }

    // Done with the material buffer
    pD3DXMtrlBuffer -> Release();

    return S_OK;
}

// Render the mesh on the given device.
// Only call this inside a 'BeginScene' and 'EndScene' pair.

void MESHCLASS::Render(LPDIRECT3DDEVICE9 device)
{
	// Draw the mesh...
	// Draw the mesh in sections - according to the different textures and materials.
	for (DWORD i = 0; i < dwNumMaterials; i++)
	{
		// Select a material and texture.
		g_pd3dDevice -> SetMaterial(&(MeshMaterials[i]));
		g_pd3dDevice -> SetTexture(0, MeshTextures[i]);
		// Render the section that uses this material and texture.
		Mesh -> DrawSubset(i);
	}

	g_pd3dDevice -> SetTexture(0, 0);
}
