import fetch from "node-fetch";
import { ContractTag, ITagService } from "atq-types";

const SUBGRAPH_URLS: Record<string, { decentralized: string }> = {
  // All endpoints below correspond to the official Sablier's subgraphs listed here: https://docs.sablier.com/api/airdrops/indexers#the-graph
  
  // Base
  "8453": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/QmRUrQb8XjTjWA6C6WTioq4RZkYrAcSSa754bYNRRbgGov",
  },
  // Polygon
  "137": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/QmVVpjQYnrrgXmYP52XopECZ1E9StvqVMoLotbFpRmcJuP",
  },
  // Arbitrum
  "42161": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/QmcxwrM2i5A4bn1Q9SvmTT1JPsLD6Y3aCNSR5BPaGQKsFs",
  },
  // Avalanche
  "43114": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/QmVZ5cKtmy29jWPW582amTbCeicgvmMwXz9iH3bmta9hWP",
  },
  // BSC
  "56": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/Qmbt1KcCMuffXTYZtuPvBeWpR7y2nERjtEbNYhRuGkmwSg",
  },
  // Ethereum
  "1": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/QmZ6iEiUhPdUWbSJUYkiB75zjqvaVq2pcuR5X9bxp9jiQ1",
  },
  // Gnosis
  "100": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/QmUpLmpyhZv2f7CvWPcXf65291hwv3uRPu2VpaWA1hNsyB",
  },
  // Linea
  "59144": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/QmSbvNwzCsrLmjBEG1s4s2zdwUwM5XoUi1chAW1eTp8UQQ",
  },
  // Optimism
  "10": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/QmPexmwx46UY2D4EG9zdJBJmLPKA4aceZe5A6tZRtM891V",
  },
  // Scroll
  "534352": {
    decentralized:
      "https://gateway-arbitrum.network.thegraph.com/api/[api-key]/deployments/id/QmRZxA3zh4vfvfkSNqskR9fVHB1JCmtAhKL1U64KrcXYuA",
  },
};

const PROTOCOL_NETWORKS: Record<string, { network: string }> = {
  "8453": {
    network:
      "Base",
  },
  "137": {
    network:
      "Polygon Mainnet",
  },
  "42161": {
    network:
      "Arbitrum One",
  },
  "43114": {
    network:
      "Avalanche C-Chain",
  },
  "56": {
    network:
      "BSC",
  },
  "1": {
    network:
      "Ethereum Mainnet",
  },
  "100": {
    network:
      "Gnosis",
  },
  "59144": {
    network:
      "Linea",
  },
  "10": {
    network:
      "OP Mainnet",
  },
  "534352": {
    network:
      "Scroll",
  },
};

interface Factory {
  address: string;
  alias: string;
}

interface GraphQLData {
  factories: Factory[];
}

interface GraphQLResponse {
  data?: GraphQLData;
  errors?: { message: string }[];
}

// defining headers for query
const headers: Record<string, string> = {
  "Content-Type": "application/json",
  Accept: "application/json",
};

const GET_FACTORIES_QUERY = `
  query GetFactories($lastAddress: Bytes!) {
    factories(
      first: 1000,
      orderBy: address,
      orderDirection: asc,
      where: { address_gt: $lastAddress }
    ) {
      address
      alias
    }
  }
`;

function isError(e: unknown): e is Error {
  return (
    typeof e === "object" &&
    e !== null &&
    "message" in e &&
    typeof (e as Error).message === "string"
  );
}

const camelCaseToSpaced = (input: string): string => {
  // This regular expression finds all occurrences where a lowercase letter or a number is directly followed by an uppercase letter and inserts a space between them.
  return input.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
};

async function fetchData(
  subgraphUrl: string,
  lastAddress: string
): Promise<Factory[]> {
  const response = await fetch(subgraphUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({
      query: GET_FACTORIES_QUERY,
      variables: { lastAddress },
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const result = (await response.json()) as GraphQLResponse;
  if (result.errors) {
    console.error(`GraphQL query failed with ${result.errors.length} error(s)`);
    throw new Error(
      "GraphQL query failed - check network connectivity and API key"
    );
  }
  if (!result.data || !result.data.factories) {
    throw new Error("No factories data found.");
  }
  return result.data.factories;
}

function prepareUrl(chainID: string, apiKey: string): string {
  const urls = SUBGRAPH_URLS[chainID];
  if (!urls || isNaN(Number(chainID))) {
    const supportedChainIDs = Object.keys(SUBGRAPH_URLS).join(", ");

    throw new Error(
      `Unsupported or invalid Chain ID provided: ${chainID}. Only the following values are accepted: ${supportedChainIDs}`
    );
  }
  return urls.decentralized.replace("[api-key]", encodeURIComponent(apiKey));
}

function truncateString(text: string, maxLength: number) {
  if (text.length > maxLength) {
    return text.substring(0, maxLength - 3) + "..."; // Subtract 3 for the ellipsis
  }
  return text;
}

function containsHtmlOrMarkdown(text: string): boolean {
  // Enhanced security validation
  const patterns = [
    /<[^>]+>/, // HTML tags
    /javascript:/i, // JavaScript protocol
    /data:/i, // Data protocol
    /vbscript:/i, // VBScript protocol
    /on\w+\s*=/i, // Event handlers (onclick, onload, etc.)
    /<script/i, // Script tags
    /&\w+;/, // HTML entities
    /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/, // Control characters
  ];

  return patterns.some((pattern) => pattern.test(text));
}

function isValidAddress(address: string): boolean {
  // Ethereum address validation: 42 chars, starts with 0x, hex only
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

// Local helper function used by returnTags
function transformfactoriesToTags(
  chainID: string,
  factories: Factory[]
): ContractTag[] {
  const validFactories: Factory[] = [];

  factories.forEach((factory) => {
    const factoryAliasInvalid =
      containsHtmlOrMarkdown(factory.alias) || !factory.alias;

    const addressInvalid = !isValidAddress(factory.address);


    if (
      factoryAliasInvalid ||
      addressInvalid
    ) {
      console.log(
        `Factory rejected due to invalid content. Factory address: ${factory.address?.substring(
          0,
          10
        )}...`
      );
    } else {
      validFactories.push(factory);
    }
  });

  return validFactories.map((factory) => {
    // Public Name Tag must be at most 50 characters; we reserve 15 chars for " Merkle Factory" 
    
    const maxFactoryAliasLength = 35;
    const truncatedFactoryAlias = truncateString(factory.alias, maxFactoryAliasLength);

    return {
      "Contract Address": `eip155:${chainID}:${factory.address}`,
      "Public Name Tag": `${truncatedFactoryAlias} Merkle Factory`,
      "Project Name": "Sablier",
      "UI/Website Link": "https://sablier.com/",
      "Public Note":  `Sablier's ${factory.alias} Merkle Factory on ${PROTOCOL_NETWORKS[chainID].network} network`
    };

  });
  
}

// The main logic for this module
class TagService implements ITagService {
  // Using an arrow function for returnTags
  returnTags = async (
    chainID: string,
    apiKey: string
  ): Promise<ContractTag[]> => {
    // For bytes-based cursor values (e.g. IDs) we must start with a valid minimal value (zero address)
    let lastAddress: string = "0x0000000000000000000000000000000000000000";
    let allTags: ContractTag[] = [];
    let isMore = true;

    const url = prepareUrl(chainID, apiKey);

    while (isMore) {
      try {
        const factories = await fetchData(url, lastAddress);
        allTags.push(...transformfactoriesToTags(chainID, factories));

        isMore = factories.length === 1000;
        if (isMore) {
          lastAddress = factories[factories.length - 1].address;
        }
      } catch (error) {
        if (isError(error)) {
          console.error(`An error occurred: ${error.message}`);
          throw new Error(`Failed fetching data: ${error}`); // Propagate a new error with more context
        } else {
          console.error("An unknown error occurred.");
          throw new Error(
            "An unknown error occurred during fetch operation."
          ); // Throw with a generic error message if the error type is unknown
        }
      }
    }
    return allTags;
  };
}

// Creating an instance of TagService
const tagService = new TagService();

// Exporting the returnTags method directly
export const returnTags = tagService.returnTags;
