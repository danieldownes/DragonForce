// Mesh.cpp: implementation of the CMesh class.
//
//////////////////////////////////////////////////////////////////////

// ddEDIT -- added 'LoadMeshDir' for directory structure support

#include "Mesh.h"

//////////////////////////////////////////////////////////////////////
// Construction/Destruction
//////////////////////////////////////////////////////////////////////
CMesh::CMesh() // Constructor. Sets all pointers to null.
{
	m_Mesh = NULL;
	m_MeshMaterials = NULL;
	m_MeshTextures  = NULL;
	m_dwNumMaterials = 0;
}

// Destructor. Delete the resources.
CMesh::~CMesh()
{
    if (m_MeshMaterials != NULL) delete[] m_MeshMaterials;

    if (m_MeshTextures != NULL)
    {
        for (DWORD i = 0; i < m_dwNumMaterials; i++)
        {
            if(m_MeshTextures[i]) m_MeshTextures[i] -> Release();
        }
        delete[] m_MeshTextures;
    }

    if (m_Mesh != NULL) m_Mesh -> Release();
}

// Load a mesh into this object.



HRESULT CMesh::LoadMeshDir(LPDIRECT3DDEVICE9 g_pD3DDevice, LPCTSTR filename, LPTSTR baseDir)
{
    LPD3DXBUFFER pD3DXMtrlBuffer;

	char sTemp[1000];

	strcpy(sTemp,baseDir);
	strcat(sTemp,filename);

    // Load the mesh from the specified file
    if (FAILED(D3DXLoadMeshFromX(sTemp, D3DXMESH_SYSTEMMEM,
                                 g_pD3DDevice,
								 NULL, 
                                 &pD3DXMtrlBuffer,
								 NULL,
								 &m_dwNumMaterials, 
                                 &m_Mesh)))
    {
		MessageBox(NULL, "Cannot find X file", "Load Mesh", MB_OK);
        return E_FAIL;
    }
    // Extract the material properties and texture names from the pD3DXMtrlBuffer
    D3DXMATERIAL *d3dxMaterials = (D3DXMATERIAL*)pD3DXMtrlBuffer -> GetBufferPointer();
    // Create new textures and materials in memory.
	m_MeshMaterials = new D3DMATERIAL9[ m_dwNumMaterials ];
    m_MeshTextures  = new LPDIRECT3DTEXTURE9[ m_dwNumMaterials ];
    for (DWORD i = 0; i < m_dwNumMaterials; i++)
    {
        // Copy the material
        m_MeshMaterials[i] = d3dxMaterials[i].MatD3D;

        // Set the ambient color for the material (D3DX does not do this)
        m_MeshMaterials[i].Ambient = m_MeshMaterials[i].Diffuse;
        m_MeshTextures[i] = NULL;
        if (d3dxMaterials[i].pTextureFilename != NULL && 
            lstrlen(d3dxMaterials[i].pTextureFilename) > 0 )
        {
			strcpy(sTemp,baseDir);
			strcat(sTemp,d3dxMaterials[i].pTextureFilename);

            // Create the texture
            if (FAILED(D3DXCreateTextureFromFile(g_pD3DDevice, 
                                                 sTemp, 
                                                 &m_MeshTextures[i])))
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

HRESULT CMesh::LoadMesh(LPDIRECT3DDEVICE9 g_pD3DDevice, LPCTSTR filename)
{
	return LoadMeshDir(g_pD3DDevice,filename, "");
}


// Render the mesh on the given device.
// Only call this inside a 'BeginScene' and 'EndScene' pair.
void CMesh::Render(LPDIRECT3DDEVICE9 g_pD3DDevice)
{
	// Draw the mesh...
	// Draw the mesh in sections - according to the different textures and materials.
	for (DWORD i = 0; i < m_dwNumMaterials; i++)
	{
		// Select a material and texture.
		g_pD3DDevice -> SetMaterial(&(m_MeshMaterials[i]));
		g_pD3DDevice -> SetTexture(0, m_MeshTextures[i]);
		// Render the section that uses this material and texture.
		m_Mesh -> DrawSubset(i);
	}
}

